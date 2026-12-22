import type { ModerationStatus, QuestRef, QuestSearch } from "@/domain";

/** Single source of TanStack Query keys (hierarchical, so invalidation by prefix works). */
export const queryKeys = {
  categories: ["categories"] as const,
  quests: {
    all: ["quests"] as const,
    search: (q: QuestSearch, viewer: string | null) => ["quests", "search", q, viewer] as const,
    detail: (ref: QuestRef, viewer: string | null) => ["quests", "detail", ref.giverId, ref.slug, viewer] as const,
  },
  adventurers: {
    all: ["adventurers"] as const,
    one: (id: string) => ["adventurers", id] as const,
    top: (limit: number) => ["adventurers", "top", limit] as const,
  },
  activity: {
    all: ["activity"] as const,
    recent: (limit: number) => ["activity", "recent", limit] as const,
  },
  moderation: {
    all: ["moderation"] as const,
    queue: (status: ModerationStatus) => ["moderation", "queue", status] as const,
    counts: ["moderation", "counts"] as const,
    accounts: ["moderation", "accounts"] as const,
  },
};
