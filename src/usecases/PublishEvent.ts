import { z } from "zod";
import {
  type NostrEvent,
  type PublishResultDTO,
  type Quest,
  type QuestStatus,
  KIND,
  addressOf,
  deletionTargets,
  parseCompletion,
  parseQuest,
  parseTavern,
  rewardsEqual,
  validateEventShape,
} from "@/models";
import type { Clock, EventBus, EventRepository, Logger, RateLimiter, SignatureVerifier } from "./ports";
import { type QuestThread, buildQuestThread, effectiveQuestStatus, questRelatedFilters, referencedQuestAddress } from "./questThread";

/** Max seconds an event's created_at may be ahead of the node clock. */
export const MAX_FUTURE_DRIFT_SECONDS = 10 * 60;

const hex = (len: number) => z.string().regex(new RegExp(`^[0-9a-f]{${len}}$`));

/** Wire-level structure of a Nostr event (before signature / semantic checks). */
export const nostrEventSchema = z.object({
  id: hex(64),
  pubkey: hex(64),
  sig: hex(128),
  kind: z.number().int().min(0).max(65535),
  created_at: z.number().int().min(0),
  tags: z.array(z.array(z.string())),
  content: z.string(),
});

export interface PublishEventDeps {
  repo: EventRepository;
  bus: EventBus;
  verifier: SignatureVerifier;
  clock: Clock;
  logger: Logger;
  limits: {
    /** all events, keyed by pubkey */
    events: RateLimiter;
    /** quest posts/updates (kind 30500), keyed by pubkey */
    quests: RateLimiter;
  };
}

type Verdict = { ok: true } | { ok: false; message: string };
const accept: Verdict = { ok: true };
const reject = (message: string): Verdict => ({ ok: false, message });

interface QuestState {
  quest: Quest;
  thread: QuestThread;
  status: QuestStatus;
}

/**
 * Accepts a signed event from a client (HTTP or relay), enforces the guild's rules, stores it and broadcasts it.
 * Publishes are serialized so state-dependent checks (duplicates, status transitions) can't race.
 */
export class PublishEvent {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly deps: PublishEventDeps) {}

  execute(raw: unknown): Promise<PublishResultDTO> {
    const run = this.queue.then(() => this.publish(raw));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async publish(raw: unknown): Promise<PublishResultDTO> {
    const eventId = typeof (raw as { id?: unknown })?.id === "string" ? (raw as { id: string }).id : "";
    const result = (ok: boolean, message: string): PublishResultDTO => ({ ok, eventId, message });

    const parsed = nostrEventSchema.safeParse(raw);
    if (!parsed.success) return result(false, "invalid: malformed event");
    const event: NostrEvent = parsed.data;

    try {
      if (!this.deps.verifier.verify(event)) return result(false, "invalid: bad signature or id");
      const shape = validateEventShape(event);
      if (!shape.ok) return result(false, shape.reason);
      if (event.created_at > this.deps.clock.now() + MAX_FUTURE_DRIFT_SECONDS)
        return result(false, "invalid: created_at is too far in the future");

      if (!this.deps.limits.events.tryConsume(event.pubkey)) return result(false, "rate-limited: slow down, adventurer");
      if (event.kind === KIND.QUEST && !this.deps.limits.quests.tryConsume(event.pubkey))
        return result(false, "rate-limited: too many quest posts this hour");

      if (await this.deps.repo.getById(event.id)) return result(true, "duplicate: already have this event");

      const verdict = await this.checkRules(event);
      if (!verdict.ok) return result(false, verdict.message);

      if (event.kind === KIND.DELETION) {
        const deleted = await this.deps.repo.deleteOwned(deletionTargets(event), event.pubkey);
        this.deps.logger.debug("deletion processed", { id: event.id, deleted: deleted.length });
      }

      const saved = await this.deps.repo.save(event);
      if (saved.status === "duplicate") return result(true, "duplicate: already have this event");
      if (saved.status === "stale") return result(false, "duplicate: have newer version");

      this.deps.bus.publish(event);
      return result(true, "");
    } catch (err) {
      this.deps.logger.error("publish failed", { id: event.id, error: String(err) });
      return result(false, "error: could not store event");
    }
  }

  /* ---------------- business rules ---------------- */

  private async checkRules(event: NostrEvent): Promise<Verdict> {
    switch (event.kind) {
      case KIND.QUEST:
        return this.checkQuest(event);
      case KIND.QUEST_APPLICATION:
        return this.checkApplication(event);
      case KIND.QUEST_SUBMISSION:
        return this.checkSubmission(event);
      case KIND.QUEST_COMPLETION:
        return this.checkCompletion(event);
      case KIND.REACTION:
      case KIND.COMMENT:
        return (await this.loadQuestState(referencedQuestAddress(event))) ? accept : reject("invalid: quest not found");
      case KIND.DELETION:
        return this.checkDeletion(event);
      default:
        // profiles and taverns: anyone may publish their own
        return accept;
    }
  }

  private async loadQuestState(address: string | undefined): Promise<QuestState | null> {
    if (!address) return null;
    const event = await this.deps.repo.getByAddress(address);
    const quest = event && parseQuest(event);
    if (!quest) return null;
    const thread = buildQuestThread(quest, await this.deps.repo.query(questRelatedFilters(address)));
    return { quest, thread, status: effectiveQuestStatus(quest, thread, this.deps.clock.now()) };
  }

  private async checkQuest(event: NostrEvent): Promise<Verdict> {
    const next = parseQuest(event)!; // shape already validated
    const tavernEvent = await this.deps.repo.getByAddress(next.tavern);
    if (!tavernEvent || !parseTavern(tavernEvent)) return reject("invalid: tavern not found");

    const current = await this.loadQuestState(addressOf(event));
    if (!current) {
      if (next.postedStatus === "assigned") return reject("invalid: a new quest cannot be assigned yet");
      return accept;
    }
    if (event.created_at < current.quest.createdAt) return reject("duplicate: have newer version");

    const prev = current.quest;
    if (current.status === "completed") return reject("blocked: quest is already completed");
    if (current.status === "cancelled") return reject("blocked: quest was cancelled");

    const locked = prev.postedStatus === "assigned" || next.postedStatus === "assigned";
    if (locked && !rewardsEqual(prev.rewards, next.rewards))
      return reject("blocked: rewards cannot change once the quest is assigned");

    if (next.postedStatus === "assigned" && next.assignee !== prev.assignee) {
      if (next.assignee === next.pubkey) return reject("invalid: you cannot assign your own quest to yourself");
      if (!current.thread.applications.some((a) => a.pubkey === next.assignee))
        return reject("invalid: the assignee has not applied to this quest");
    }
    return accept;
  }

  /** Completion receipts and completed quests are the guild's ledger: they cannot be deleted. */
  private async checkDeletion(event: NostrEvent): Promise<Verdict> {
    for (const id of deletionTargets(event)) {
      const target = await this.deps.repo.getById(id);
      if (!target || target.pubkey !== event.pubkey) continue;
      if (target.kind === KIND.QUEST_COMPLETION) return reject("blocked: completion receipts are permanent");
      if (target.kind === KIND.QUEST && (await this.loadQuestState(addressOf(target)))?.status === "completed")
        return reject("blocked: completed quests are permanent");
    }
    return accept;
  }

  private async checkApplication(event: NostrEvent): Promise<Verdict> {
    const state = await this.loadQuestState(referencedQuestAddress(event));
    if (!state) return reject("invalid: quest not found");
    if (state.quest.pubkey === event.pubkey) return reject("invalid: you cannot apply to your own quest");
    if (state.thread.applications.some((a) => a.pubkey === event.pubkey))
      return reject("duplicate: already applied");
    if (state.status !== "open") return reject(`blocked: quest is ${state.status}`);
    return accept;
  }

  private async checkSubmission(event: NostrEvent): Promise<Verdict> {
    const state = await this.loadQuestState(referencedQuestAddress(event));
    if (!state) return reject("invalid: quest not found");
    if (state.quest.assignee !== event.pubkey) return reject("blocked: only the assigned adventurer can submit proof");
    if (state.status !== "assigned" && state.status !== "submitted") return reject(`blocked: quest is ${state.status}`);
    return accept;
  }

  private async checkCompletion(event: NostrEvent): Promise<Verdict> {
    const receipt = parseCompletion(event)!;
    const state = await this.loadQuestState(receipt.questAddress);
    if (!state) return reject("invalid: quest not found");
    const { quest } = state;
    if (quest.pubkey !== event.pubkey) return reject("blocked: only the quest giver can confirm completion");
    if (state.status === "completed") return reject("duplicate: quest already completed");
    if (state.status !== "assigned" && state.status !== "submitted") return reject(`blocked: quest is ${state.status}`);
    if (receipt.adventurer !== quest.assignee) return reject("invalid: receipt must name the assigned adventurer");
    if (!rewardsEqual(receipt.rewards, quest.rewards)) return reject("invalid: receipt rewards must match the quest rewards");
    return accept;
  }
}
