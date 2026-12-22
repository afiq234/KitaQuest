import {
  type EventTemplate,
  type NostrEvent,
  type ProfileDraft,
  type Quest,
  type QuestDraft,
  type TavernDraft,
  type VoteDirection,
  KIND,
  buildApplicationEvent,
  buildCommentEvent,
  buildCompletionEvent,
  buildProfileEvent,
  buildQuestEvent,
  buildQuestStatusEvent,
  buildSubmissionEvent,
  buildTavernEvent,
  buildVoteEvent,
  makeAddress,
  parseQuest,
} from "@/models";
import type { Clock, EventRepository, EventSigner, Logger, SecretKey } from "./ports";
import type { PublishEvent } from "./PublishEvent";

/* ---------------- scenario description (data lives in infrastructure) ---------------- */

export interface SeedQuest {
  /** index into scenario.npcs */
  author: number;
  dTag: string;
  /** tavern slug (taverns are owned by the node identity) */
  tavern: string;
  draft: Omit<QuestDraft, "tavern" | "deadline">;
  postedHoursAgo: number;
  /** deadline relative to now (may be negative for an expired quest) */
  deadlineInHours?: number;
  /** offsets are hours after the quest was posted */
  applications?: { by: number; message: string; hoursAfter: number }[];
  assign?: { to: number; hoursAfter: number };
  submission?: { note: string; image?: string; hoursAfter: number };
  completion?: { rating: number; review: string; hoursAfter: number };
  cancel?: { hoursAfter: number };
  votes?: { by: number; direction: VoteDirection }[];
  comments?: { by: number; content: string; hoursAfter: number }[];
}

export interface SeedScenario {
  nodeProfile: ProfileDraft;
  taverns: TavernDraft[];
  npcs: ProfileDraft[];
  quests: SeedQuest[];
}

export interface SeedIdentities {
  node: SecretKey;
  /** must have at least scenario.npcs.length keys */
  npcs: SecretKey[];
}

export interface SeedResult {
  tavernsSeeded: boolean;
  demoSeeded: boolean;
  published: number;
  rejected: number;
}

const HOUR = 3600;

/**
 * Idempotent startup seeding: guild taverns + node profile when no taverns exist,
 * and (optionally) a demo world of NPC quests when no quests exist.
 * Every event goes through PublishEvent, so demo data obeys the same rules as real users.
 */
export class SeedNetwork {
  constructor(
    private readonly deps: {
      repo: EventRepository;
      publish: PublishEvent;
      signer: EventSigner;
      clock: Clock;
      logger: Logger;
    },
  ) {}

  async execute(scenario: SeedScenario, identities: SeedIdentities, options: { demo: boolean }): Promise<SeedResult> {
    const result: SeedResult = { tavernsSeeded: false, demoSeeded: false, published: 0, rejected: 0 };
    const now = this.deps.clock.now();
    const publish = async (template: EventTemplate, key: SecretKey): Promise<NostrEvent | null> => {
      const event = this.deps.signer.sign(template, key);
      const outcome = await this.deps.publish.execute(event);
      if (outcome.ok) {
        result.published++;
        return event;
      }
      result.rejected++;
      this.deps.logger.warn("seed event rejected", { kind: event.kind, message: outcome.message });
      return null;
    };

    const nodePubkey = this.deps.signer.publicKey(identities.node);
    if ((await this.deps.repo.query([{ kinds: [KIND.TAVERN], limit: 1 }])).length === 0) {
      // taverns are back-dated a few weeks, in list order
      const base = now - 30 * 24 * HOUR;
      await publish(at(buildProfileEvent(scenario.nodeProfile), base), identities.node);
      for (const [i, draft] of scenario.taverns.entries())
        await publish(at(buildTavernEvent(draft), base + i + 1), identities.node);
      result.tavernsSeeded = true;
    }

    const hasQuests = (await this.deps.repo.query([{ kinds: [KIND.QUEST], limit: 1 }])).length > 0;
    if (!options.demo || hasQuests) return this.done(result);

    const npc = (index: number): SecretKey => {
      const key = identities.npcs[index];
      if (!key) throw new Error(`seed scenario references missing NPC #${index}`);
      return key;
    };
    const npcPubkey = (index: number) => this.deps.signer.publicKey(npc(index));

    const earliestPost = Math.max(...scenario.quests.map((q) => q.postedHoursAgo), 0);
    for (const [i, profile] of scenario.npcs.entries())
      await publish(at(buildProfileEvent(profile), now - (earliestPost + 24) * HOUR + i), npc(i));

    for (const seed of scenario.quests) {
      const postedAt = now - Math.round(seed.postedHoursAgo * HOUR);
      const time = (hoursAfter: number) => Math.min(now - 1, postedAt + Math.round(hoursAfter * HOUR));
      const authorKey = npc(seed.author);
      const draft: QuestDraft = {
        ...seed.draft,
        tavern: makeAddress(KIND.TAVERN, nodePubkey, seed.tavern),
        deadline: seed.deadlineInHours !== undefined ? now + Math.round(seed.deadlineInHours * HOUR) : undefined,
      };

      const posted = await publish(buildQuestEvent(draft, { dTag: seed.dTag, createdAt: postedAt }), authorKey);
      let quest: Quest | null = posted && parseQuest(posted);
      if (!quest) continue;

      for (const app of seed.applications ?? [])
        await publish(at(buildApplicationEvent(quest, app.message), time(app.hoursAfter)), npc(app.by));

      if (seed.assign) {
        const assigned = await publish(
          buildQuestStatusEvent(quest, "assigned", npcPubkey(seed.assign.to), time(seed.assign.hoursAfter)),
          authorKey,
        );
        quest = (assigned && parseQuest(assigned)) ?? quest;
        if (seed.submission)
          await publish(
            at(buildSubmissionEvent(quest, seed.submission.note, seed.submission.image), time(seed.submission.hoursAfter)),
            npc(seed.assign.to),
          );
        if (seed.completion)
          await publish(
            at(
              buildCompletionEvent(quest, npcPubkey(seed.assign.to), seed.completion.rating, seed.completion.review),
              time(seed.completion.hoursAfter),
            ),
            authorKey,
          );
      }
      if (seed.cancel) await publish(buildQuestStatusEvent(quest, "cancelled", undefined, time(seed.cancel.hoursAfter)), authorKey);

      for (const [i, vote] of (seed.votes ?? []).entries())
        await publish(at(buildVoteEvent(quest, vote.direction), time(0.5 + i * 0.25)), npc(vote.by));
      for (const comment of seed.comments ?? [])
        await publish(at(buildCommentEvent(quest, comment.content), time(comment.hoursAfter)), npc(comment.by));
    }
    result.demoSeeded = true;
    return this.done(result);
  }

  private done(result: SeedResult): SeedResult {
    if (result.published || result.rejected) this.deps.logger.info("seeding finished", { ...result });
    return result;
  }
}

const at = (template: EventTemplate, createdAt: number): EventTemplate => ({ ...template, created_at: createdAt });
