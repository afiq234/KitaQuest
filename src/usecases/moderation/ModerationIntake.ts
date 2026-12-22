import { KIND, type NostrEvent, addressOf, parseQuest } from "@/models";
import type { Clock, ContentScreener, EventBus, Logger, ModerationRecord, ModerationRepository } from "../ports";
import type { ModerationPolicy } from "./ModerationPolicy";

export type ModerationMode =
  /** every new quest waits for an admin (screener only flags / blocks) */
  | "manual"
  /** quests the screener allows go live at once; flagged ones wait for an admin */
  | "auto";

export interface ModerationIntakeDeps {
  bus: EventBus;
  repo: ModerationRepository;
  policy: ModerationPolicy;
  screener: ContentScreener;
  clock: Clock;
  logger: Logger;
  mode: ModerationMode;
}

/**
 * Puts every newly published quest (from the web API or any Nostr client) into the moderation queue.
 * Runs the automated screener once per quest address.
 */
export class ModerationIntake {
  private queue: Promise<unknown> = Promise.resolve();
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: ModerationIntakeDeps) {
    this.unsubscribe = deps.bus.subscribe((event) => {
      if (event.kind !== KIND.QUEST) return;
      this.queue = this.queue.then(() => this.intake(event)).catch((err) => {
        deps.logger.error("moderation intake failed", { error: String(err) });
      });
    });
  }

  /** Resolves once every queued intake has finished (used by tests). */
  idle(): Promise<unknown> {
    return this.queue;
  }

  private async intake(event: NostrEvent): Promise<void> {
    const address = addressOf(event);
    const quest = parseQuest(event);
    if (!address || !quest) return;
    if (await this.deps.repo.get(address)) return; // already screened (status updates re-publish the quest)
    if (this.deps.policy.isTrusted(event.pubkey)) return;

    const result = await this.deps.screener.screen({ kind: "quest", text: `${quest.title}\n${quest.description}\n${quest.location ?? ""}` });
    const now = this.deps.clock.now();
    const record: ModerationRecord = { address, pubkey: event.pubkey, status: "pending", flags: result.flags, createdAt: now };
    if (result.verdict === "block") {
      Object.assign(record, { status: "rejected", reason: `Blocked automatically (${result.flags.join(", ")})`, reviewedBy: "screener", reviewedAt: now });
    } else if (result.verdict === "allow" && this.deps.mode === "auto") {
      Object.assign(record, { status: "approved", reviewedBy: "screener", reviewedAt: now });
    }
    await this.deps.repo.save(record);
    this.deps.logger.info("quest screened", { address, status: record.status, flags: record.flags });
  }

  dispose(): void {
    this.unsubscribe();
  }
}
