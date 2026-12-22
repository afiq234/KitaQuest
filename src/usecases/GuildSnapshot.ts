import {
  type AuthorDTO,
  type CompletedQuestDTO,
  type Currency,
  type NostrEvent,
  type Profile,
  type Quest,
  type QuestStatus,
  type Tavern,
  KIND,
  PATRON_REPUTATION_PER_COMPLETION,
  addressOf,
  computeProgress,
  parseProfile,
  parseQuest,
  parseTavern,
  reputationFromCompletion,
  shortName,
} from "@/models";
import { type QuestThread, buildQuestThread, effectiveQuestStatus, referencedQuestAddress } from "./questThread";

/** A quest plus everything derived about it. */
export interface QuestRecord {
  quest: Quest;
  /** created_at of the first known version */
  firstSeen: number;
  /** created_at of the current version */
  updatedAt: number;
  /** all known versions, oldest first (includes the current one) */
  versions: Quest[];
  thread: QuestThread;
}

/** Aggregated per-pubkey progression, derived from completions and posted quests. */
export interface AdventurerStats {
  xp: number;
  reputation: number;
  earnings: Map<Currency, number>;
  /** newest first */
  completions: CompletedQuestDTO[];
  ratingSum: number;
  questsPosted: number;
  questsInProgress: number;
}

const emptyStats = (): AdventurerStats => ({
  xp: 0,
  reputation: 0,
  earnings: new Map(),
  completions: [],
  ratingSum: 0,
  questsPosted: 0,
  questsInProgress: 0,
});

export interface SnapshotInput {
  /** current events (profiles, taverns, quests, quest-related events) */
  events: NostrEvent[];
  /** every known quest version (kind 30500), any order */
  questVersions: NostrEvent[];
}

/**
 * An immutable, in-memory projection of the guild built from raw events.
 * Read use cases share it, so stats (level/rank/reputation) are computed once per snapshot.
 * It can later be replaced by persisted projections behind GuildReadModel without touching use cases.
 */
export class GuildSnapshot {
  private readonly profiles = new Map<string, Profile>();
  private readonly taverns = new Map<string, Tavern>();
  private readonly questRecords = new Map<string, QuestRecord>();
  private readonly statsByPubkey = new Map<string, AdventurerStats>();

  constructor(input: SnapshotInput) {
    const related = new Map<string, NostrEvent[]>();
    const questEvents: NostrEvent[] = [];

    for (const event of input.events) {
      switch (event.kind) {
        case KIND.PROFILE: {
          const profile = parseProfile(event);
          const existing = profile && this.profiles.get(profile.pubkey);
          if (profile && (!existing || existing.updatedAt < profile.updatedAt)) this.profiles.set(profile.pubkey, profile);
          break;
        }
        case KIND.TAVERN: {
          const tavern = parseTavern(event);
          if (tavern) this.taverns.set(tavern.address, tavern);
          break;
        }
        case KIND.QUEST:
          questEvents.push(event);
          break;
        default: {
          const address = referencedQuestAddress(event);
          if (!address) break;
          const list = related.get(address);
          if (list) list.push(event);
          else related.set(address, [event]);
        }
      }
    }

    const versionsByAddress = new Map<string, Quest[]>();
    for (const event of input.questVersions) {
      const quest = parseQuest(event);
      const address = addressOf(event);
      if (!quest || !address) continue;
      const list = versionsByAddress.get(address);
      if (list) list.push(quest);
      else versionsByAddress.set(address, [quest]);
    }

    for (const event of questEvents) {
      const quest = parseQuest(event);
      if (!quest) continue;
      const versions = (versionsByAddress.get(quest.address) ?? [quest]).sort((a, b) => a.createdAt - b.createdAt);
      if (!versions.some((v) => v.id === quest.id)) versions.push(quest);
      this.questRecords.set(quest.address, {
        quest,
        firstSeen: Math.min(versions[0]!.createdAt, quest.createdAt),
        updatedAt: quest.createdAt,
        versions,
        thread: buildQuestThread(quest, related.get(quest.address) ?? []),
      });
    }

    this.computeStats();
  }

  private statsFor(pubkey: string): AdventurerStats {
    let stats = this.statsByPubkey.get(pubkey);
    if (!stats) {
      stats = emptyStats();
      this.statsByPubkey.set(pubkey, stats);
    }
    return stats;
  }

  private computeStats(): void {
    for (const { quest, thread } of this.questRecords.values()) {
      const patron = this.statsFor(quest.pubkey);
      patron.questsPosted++;
      const completion = thread.completion;
      if (completion) {
        patron.reputation += PATRON_REPUTATION_PER_COMPLETION;
        const adventurer = this.statsFor(completion.adventurer);
        const rep = reputationFromCompletion(completion.rewards.rep, completion.rating);
        adventurer.xp += completion.rewards.xp;
        adventurer.reputation += rep;
        adventurer.ratingSum += completion.rating;
        const money = completion.rewards.money;
        if (money) adventurer.earnings.set(money.currency, (adventurer.earnings.get(money.currency) ?? 0) + money.amount);
        adventurer.completions.push({
          questAddress: quest.address,
          questTitle: quest.title,
          xp: completion.rewards.xp,
          rep,
          money,
          rating: completion.rating,
          completedAt: completion.createdAt,
        });
      } else if (quest.assignee && quest.postedStatus === "assigned") {
        this.statsFor(quest.assignee).questsInProgress++;
      }
    }
    for (const stats of this.statsByPubkey.values()) stats.completions.sort((a, b) => b.completedAt - a.completedAt);
  }

  /* ---------------- accessors ---------------- */

  quests(): QuestRecord[] {
    return [...this.questRecords.values()];
  }

  quest(address: string): QuestRecord | undefined {
    return this.questRecords.get(address);
  }

  tavernList(): Tavern[] {
    return [...this.taverns.values()].sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name));
  }

  tavern(address: string): Tavern | undefined {
    return this.taverns.get(address);
  }

  profile(pubkey: string): Profile | undefined {
    return this.profiles.get(pubkey);
  }

  stats(pubkey: string): AdventurerStats {
    return this.statsByPubkey.get(pubkey) ?? emptyStats();
  }

  /** Pubkeys with at least one completion or posted quest. */
  rankedPubkeys(): string[] {
    return [...this.statsByPubkey.entries()]
      .filter(([, s]) => s.completions.length > 0 || s.questsPosted > 0)
      .map(([pubkey]) => pubkey);
  }

  status(record: QuestRecord, now: number): QuestStatus {
    return effectiveQuestStatus(record.quest, record.thread, now);
  }

  displayName(pubkey: string): string {
    return this.profiles.get(pubkey)?.name ?? shortName(pubkey);
  }

  /** The ONE place AuthorDTO is built. */
  author(pubkey: string): AuthorDTO {
    const profile = this.profiles.get(pubkey);
    const stats = this.stats(pubkey);
    const progress = computeProgress(stats.xp);
    const dto: AuthorDTO = {
      pubkey,
      name: profile?.name ?? shortName(pubkey),
      level: progress.level,
      rank: progress.rank,
      reputation: stats.reputation,
    };
    if (profile?.picture) dto.picture = profile.picture;
    return dto;
  }
}
