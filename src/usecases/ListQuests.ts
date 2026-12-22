import type { QuestCardDTO, QuestListQuery, QuestSort, QuestStatus, QuestStatusFilter } from "@/models";
import type { Clock } from "./ports";
import type { GuildReadModel } from "./GuildReadModel";
import { QuestProjector } from "./QuestProjector";
import type { ModerationPolicy } from "./moderation";

export const DEFAULT_QUEST_LIMIT = 50;
export const MAX_QUEST_LIMIT = 200;

const STATUS_FILTERS: Record<QuestStatusFilter, ReadonlySet<QuestStatus> | null> = {
  open: new Set(["open"]),
  active: new Set(["open", "assigned", "submitted"]),
  all: null,
};

/** Reddit-style "hot" rank: log-scaled score plus recency, with a small boost for quests still open. */
export function hotRank(card: Pick<QuestCardDTO, "score" | "createdAt" | "status">): number {
  const s = card.score;
  const order = Math.sign(s) * Math.log10(Math.max(Math.abs(s), 1));
  return order + card.createdAt / 45000 + (card.status === "open" ? 0.5 : 0);
}

const rewardValue = (card: QuestCardDTO) => card.rewards.xp + (card.rewards.money?.amount ?? 0);

const COMPARATORS: Record<QuestSort, (a: QuestCardDTO, b: QuestCardDTO) => number> = {
  hot: (a, b) => hotRank(b) - hotRank(a),
  new: (a, b) => b.createdAt - a.createdAt,
  top: (a, b) => b.score - a.score || b.upvotes - a.upvotes,
  rewards: (a, b) => rewardValue(b) - rewardValue(a),
};

/**
 * GET /api/quests — the quest board.
 * Only approved quests are listed, except when quest givers list their own quests
 * (then every quest is included, with its moderation state).
 */
export class ListQuests {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly clock: Clock,
    private readonly moderation?: ModerationPolicy,
  ) {}

  /** `requester` is the authenticated pubkey (never taken from the query string). */
  async execute(query: QuestListQuery = {}, requester?: string): Promise<QuestCardDTO[]> {
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.moderation?.view()]);
    const ownListing = requester !== undefined && query.author === requester;
    const projector = new QuestProjector(snapshot);
    const now = this.clock.now();
    const allowed = STATUS_FILTERS[query.status ?? "active"];
    const search = query.search?.trim().toLowerCase();
    const limit = Math.min(Math.max(1, query.limit ?? DEFAULT_QUEST_LIMIT), MAX_QUEST_LIMIT);

    const cards: QuestCardDTO[] = [];
    for (const record of snapshot.quests()) {
      const { quest } = record;
      if (query.author && quest.pubkey !== query.author) continue;
      if (query.assignee && quest.assignee !== query.assignee) continue;
      if (query.tavern && snapshot.tavern(quest.tavern)?.slug !== query.tavern) continue;
      if (allowed && !allowed.has(snapshot.status(record, now))) continue;
      if (search) {
        const haystack = `${quest.title}\n${quest.description}\n${quest.location ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) continue;
      }
      const moderation = view?.resolve(quest.address, quest.pubkey);
      if (moderation && moderation.status !== "approved" && !ownListing) continue;
      const card = projector.card(record, now, query.viewer);
      if (moderation && ownListing) card.moderation = moderation;
      cards.push(card);
    }

    const compare = COMPARATORS[query.sort ?? "hot"];
    cards.sort((a, b) => compare(a, b) || b.createdAt - a.createdAt || a.id.localeCompare(b.id));
    return cards.slice(0, limit);
  }
}
