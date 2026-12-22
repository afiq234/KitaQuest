import { z } from "zod";
import { KIND } from "./kinds";
import {
  type EventTemplate,
  type NostrEvent,
  getTagValue,
  getTags,
  makeAddress,
  nowSeconds,
  randomId,
  isHex64,
} from "./nostr";
import { RANKS, type Rank } from "./progression";

/* ------------------------------------------------------------------ */
/* Vocabulary                                                          */
/* ------------------------------------------------------------------ */

export const QUEST_CATEGORIES = [
  { id: "errands", label: "Errands" },
  { id: "repairs", label: "Repairs" },
  { id: "moving", label: "Moving & Lifting" },
  { id: "tutoring", label: "Tutoring" },
  { id: "tech", label: "Tech Help" },
  { id: "gardening", label: "Gardening" },
  { id: "pets", label: "Pet Care" },
  { id: "cleaning", label: "Cleaning" },
  { id: "events", label: "Events & Gatherings" },
  { id: "other", label: "Other" },
] as const;

export type QuestCategory = (typeof QUEST_CATEGORIES)[number]["id"];
export const QUEST_CATEGORY_IDS = QUEST_CATEGORIES.map((c) => c.id) as [QuestCategory, ...QuestCategory[]];

/** Quest difficulty uses the same letter scale as adventurer ranks. */
export type Difficulty = Rank;
export const DIFFICULTIES = RANKS;

/** Upper bounds for rewards per difficulty — keeps XP farming in check. */
export const REWARD_CAPS: Record<Difficulty, { xp: number; rep: number }> = {
  F: { xp: 50, rep: 5 },
  E: { xp: 100, rep: 10 },
  D: { xp: 200, rep: 15 },
  C: { xp: 350, rep: 20 },
  B: { xp: 500, rep: 30 },
  A: { xp: 800, rep: 40 },
  S: { xp: 1200, rep: 50 },
};

export const CURRENCIES = ["MYR", "USD", "SGD", "IDR", "SATS"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Status written by the quest giver into the quest event. */
export type QuestPostedStatus = "open" | "assigned" | "cancelled";

/** Status derived by the node from all related events (what users see). */
export type QuestStatus = "open" | "assigned" | "submitted" | "completed" | "cancelled" | "expired";

export interface MoneyAmount {
  amount: number;
  currency: Currency;
}

export interface QuestRewards {
  xp: number;
  rep: number;
  /** Optional real-world reward, paid directly between users (recorded, not processed). */
  money?: MoneyAmount;
  /** Optional free-text reward, e.g. "Lunch + drinks". */
  item?: string;
}

/* ------------------------------------------------------------------ */
/* Draft (user input)                                                  */
/* ------------------------------------------------------------------ */

export const moneySchema = z.object({
  amount: z.number().positive().max(1_000_000),
  currency: z.enum(CURRENCIES),
});

export const questRewardsSchema = z.object({
  xp: z.number().int().min(0),
  rep: z.number().int().min(0),
  money: moneySchema.optional(),
  item: z.string().trim().max(80).optional(),
});

export const questDraftSchema = z
  .object({
    title: z.string().trim().min(5, "Title needs at least 5 characters").max(120),
    description: z.string().trim().min(10, "Describe the quest in at least 10 characters").max(4000),
    category: z.enum(QUEST_CATEGORY_IDS),
    difficulty: z.enum(DIFFICULTIES),
    /** Tavern address ("34550:<pubkey>:<slug>") */
    tavern: z.string().min(1, "Choose a tavern"),
    rewards: questRewardsSchema,
    location: z.string().trim().max(120).optional(),
    /** Unix seconds */
    deadline: z.number().int().positive().optional(),
  })
  .superRefine((draft, ctx) => {
    const cap = REWARD_CAPS[draft.difficulty];
    if (draft.rewards.xp > cap.xp)
      ctx.addIssue({ code: "custom", path: ["rewards", "xp"], message: `Max ${cap.xp} XP for rank ${draft.difficulty}` });
    if (draft.rewards.rep > cap.rep)
      ctx.addIssue({ code: "custom", path: ["rewards", "rep"], message: `Max ${cap.rep} reputation for rank ${draft.difficulty}` });
  });

export type QuestDraft = z.infer<typeof questDraftSchema>;

/* ------------------------------------------------------------------ */
/* Entity                                                              */
/* ------------------------------------------------------------------ */

export interface Quest {
  id: string;
  address: string;
  pubkey: string;
  dTag: string;
  title: string;
  description: string;
  category: QuestCategory;
  difficulty: Difficulty;
  rewards: QuestRewards;
  location?: string;
  postedStatus: QuestPostedStatus;
  assignee?: string;
  tavern: string;
  deadline?: number;
  createdAt: number;
}

/* ------------------------------------------------------------------ */
/* Event <-> entity                                                    */
/* ------------------------------------------------------------------ */

export function rewardsToTags(rewards: QuestRewards): string[][] {
  const tags: string[][] = [
    ["reward", "xp", String(rewards.xp)],
    ["reward", "rep", String(rewards.rep)],
  ];
  if (rewards.money) tags.push(["reward", "money", String(rewards.money.amount), rewards.money.currency]);
  if (rewards.item) tags.push(["reward", "item", rewards.item]);
  return tags;
}

export function rewardsFromTags(event: Pick<EventTemplate, "tags">): QuestRewards {
  const rewards: QuestRewards = { xp: 0, rep: 0 };
  for (const [, type, value, extra] of getTags(event, "reward")) {
    if (type === "xp") rewards.xp = Math.max(0, Math.floor(Number(value) || 0));
    else if (type === "rep") rewards.rep = Math.max(0, Math.floor(Number(value) || 0));
    else if (type === "money" && Number(value) > 0 && (CURRENCIES as readonly string[]).includes(extra ?? ""))
      rewards.money = { amount: Number(value), currency: extra as Currency };
    else if (type === "item" && value) rewards.item = value;
  }
  return rewards;
}

export function rewardsEqual(a: QuestRewards, b: QuestRewards): boolean {
  return (
    a.xp === b.xp &&
    a.rep === b.rep &&
    (a.item ?? "") === (b.item ?? "") &&
    (a.money?.amount ?? 0) === (b.money?.amount ?? 0) &&
    (a.money?.currency ?? "") === (b.money?.currency ?? "")
  );
}

export interface QuestEventOptions {
  dTag?: string;
  status?: QuestPostedStatus;
  assignee?: string;
  createdAt?: number;
}

export function buildQuestEvent(draft: QuestDraft, opts: QuestEventOptions = {}): EventTemplate {
  const status = opts.status ?? "open";
  const tags: string[][] = [
    ["d", opts.dTag ?? randomId()],
    ["title", draft.title],
    ["t", draft.category],
    ["difficulty", draft.difficulty],
    ...rewardsToTags(draft.rewards),
    ["status", status],
    ["a", draft.tavern],
    ["alt", `KitaQuest quest: ${draft.title}`],
  ];
  if (draft.location) tags.push(["location", draft.location]);
  if (draft.deadline) tags.push(["deadline", String(draft.deadline)]);
  if (status === "assigned" && opts.assignee) tags.push(["p", opts.assignee]);
  return { kind: KIND.QUEST, created_at: opts.createdAt ?? nowSeconds(), tags, content: draft.description };
}

export function questToDraft(quest: Quest): QuestDraft {
  return {
    title: quest.title,
    description: quest.description,
    category: quest.category,
    difficulty: quest.difficulty,
    tavern: quest.tavern,
    rewards: quest.rewards,
    location: quest.location,
    deadline: quest.deadline,
  };
}

/** Re-publish an existing quest with a new posted status (assign / cancel / reopen). */
export function buildQuestStatusEvent(
  quest: Quest,
  status: QuestPostedStatus,
  assignee?: string,
  createdAt: number = Math.max(nowSeconds(), quest.createdAt + 1),
): EventTemplate {
  return buildQuestEvent(questToDraft(quest), { dTag: quest.dTag, status, assignee, createdAt });
}

export function parseQuest(event: NostrEvent): Quest | null {
  if (event.kind !== KIND.QUEST) return null;
  const dTag = getTagValue(event, "d");
  const title = getTagValue(event, "title");
  const category = getTagValue(event, "t") as QuestCategory | undefined;
  const difficulty = getTagValue(event, "difficulty") as Difficulty | undefined;
  const tavern = getTags(event, "a").find((t) => t[1]?.startsWith(`${KIND.TAVERN}:`))?.[1];
  const status = (getTagValue(event, "status") ?? "open") as QuestPostedStatus;
  if (!dTag || !title || !tavern) return null;
  if (!category || !QUEST_CATEGORY_IDS.includes(category)) return null;
  if (!difficulty || !(DIFFICULTIES as readonly string[]).includes(difficulty)) return null;
  if (!["open", "assigned", "cancelled"].includes(status)) return null;
  const assignee = getTagValue(event, "p");
  const deadline = Number(getTagValue(event, "deadline"));
  return {
    id: event.id,
    address: makeAddress(KIND.QUEST, event.pubkey, dTag),
    pubkey: event.pubkey,
    dTag,
    title,
    description: event.content,
    category,
    difficulty,
    rewards: rewardsFromTags(event),
    location: getTagValue(event, "location") || undefined,
    postedStatus: status,
    assignee: status === "assigned" && isHex64(assignee) ? assignee : undefined,
    tavern,
    deadline: Number.isFinite(deadline) && deadline > 0 ? deadline : undefined,
    createdAt: event.created_at,
  };
}
