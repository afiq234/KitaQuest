import { KIND } from "./kinds";
import { type EventTemplate, type NostrEvent, getTagValue, getTags, nowSeconds, isHex64 } from "./nostr";
import { type Quest, type QuestRewards, rewardsFromTags, rewardsToTags } from "./quest";

/**
 * Events that reference a quest. Every one carries ["a", questAddress] and ["p", questAuthor].
 */

const questRefTags = (quest: Pick<Quest, "address" | "pubkey">): string[][] => [
  ["a", quest.address],
  ["p", quest.pubkey],
];

/* ---------------- Application (1501) ---------------- */

export interface QuestApplication {
  id: string;
  questAddress: string;
  pubkey: string;
  message: string;
  createdAt: number;
}

export function buildApplicationEvent(quest: Pick<Quest, "address" | "pubkey">, message: string): EventTemplate {
  return {
    kind: KIND.QUEST_APPLICATION,
    created_at: nowSeconds(),
    tags: [...questRefTags(quest), ["alt", "KitaQuest quest application"]],
    content: message.trim().slice(0, 1000),
  };
}

export function parseApplication(event: NostrEvent): QuestApplication | null {
  if (event.kind !== KIND.QUEST_APPLICATION) return null;
  const questAddress = getTagValue(event, "a");
  if (!questAddress) return null;
  return { id: event.id, questAddress, pubkey: event.pubkey, message: event.content, createdAt: event.created_at };
}

/* ---------------- Submission / proof (1502) ---------------- */

export interface QuestSubmission {
  id: string;
  questAddress: string;
  pubkey: string;
  note: string;
  image?: string;
  createdAt: number;
}

export function buildSubmissionEvent(
  quest: Pick<Quest, "address" | "pubkey">,
  note: string,
  image?: string,
): EventTemplate {
  const tags = [...questRefTags(quest), ["alt", "KitaQuest quest submission"]];
  if (image) tags.push(["image", image]);
  return { kind: KIND.QUEST_SUBMISSION, created_at: nowSeconds(), tags, content: note.trim().slice(0, 2000) };
}

export function parseSubmission(event: NostrEvent): QuestSubmission | null {
  if (event.kind !== KIND.QUEST_SUBMISSION) return null;
  const questAddress = getTagValue(event, "a");
  if (!questAddress) return null;
  return {
    id: event.id,
    questAddress,
    pubkey: event.pubkey,
    note: event.content,
    image: getTagValue(event, "image") || undefined,
    createdAt: event.created_at,
  };
}

/* ---------------- Completion receipt (1503) ---------------- */

export interface QuestCompletion {
  id: string;
  questAddress: string;
  /** quest giver (author of the receipt) */
  pubkey: string;
  adventurer: string;
  rewards: QuestRewards;
  /** 1..5 */
  rating: number;
  review: string;
  createdAt: number;
}

export function buildCompletionEvent(
  quest: Pick<Quest, "address" | "id" | "rewards">,
  adventurer: string,
  rating: number,
  review: string,
): EventTemplate {
  return {
    kind: KIND.QUEST_COMPLETION,
    created_at: nowSeconds(),
    tags: [
      ["a", quest.address],
      ["e", quest.id],
      ["p", adventurer],
      ...rewardsToTags(quest.rewards),
      ["rating", String(Math.min(5, Math.max(1, Math.round(rating))))],
      ["alt", "KitaQuest quest completion receipt"],
    ],
    content: review.trim().slice(0, 1000),
  };
}

export function parseCompletion(event: NostrEvent): QuestCompletion | null {
  if (event.kind !== KIND.QUEST_COMPLETION) return null;
  const questAddress = getTagValue(event, "a");
  const adventurer = getTagValue(event, "p");
  const rating = Number(getTagValue(event, "rating"));
  if (!questAddress || !isHex64(adventurer) || !(rating >= 1 && rating <= 5)) return null;
  return {
    id: event.id,
    questAddress,
    pubkey: event.pubkey,
    adventurer,
    rewards: rewardsFromTags(event),
    rating: Math.round(rating),
    review: event.content,
    createdAt: event.created_at,
  };
}

/* ---------------- Vote (NIP-25 reaction, kind 7) ---------------- */

export type VoteDirection = 1 | -1;

export interface Vote {
  id: string;
  questAddress: string;
  pubkey: string;
  direction: VoteDirection;
  createdAt: number;
}

export function buildVoteEvent(quest: Pick<Quest, "address" | "pubkey">, direction: VoteDirection): EventTemplate {
  return {
    kind: KIND.REACTION,
    created_at: nowSeconds(),
    tags: [...questRefTags(quest), ["k", String(KIND.QUEST)]],
    content: direction === 1 ? "+" : "-",
  };
}

export function parseVote(event: NostrEvent): Vote | null {
  if (event.kind !== KIND.REACTION) return null;
  const questAddress = getTagValue(event, "a");
  if (!questAddress?.startsWith(`${KIND.QUEST}:`)) return null;
  if (event.content !== "+" && event.content !== "-") return null;
  return {
    id: event.id,
    questAddress,
    pubkey: event.pubkey,
    direction: event.content === "+" ? 1 : -1,
    createdAt: event.created_at,
  };
}

/* ---------------- Comment (NIP-22, kind 1111) ---------------- */

export interface Comment {
  id: string;
  questAddress: string;
  pubkey: string;
  content: string;
  parentId?: string;
  createdAt: number;
}

export function buildCommentEvent(
  quest: Pick<Quest, "address" | "pubkey">,
  content: string,
  parent?: { id: string; pubkey: string },
): EventTemplate {
  const root = [
    ["A", quest.address],
    ["K", String(KIND.QUEST)],
    ["P", quest.pubkey],
  ];
  const parentTags = parent
    ? [
        ["e", parent.id],
        ["k", String(KIND.COMMENT)],
        ["p", parent.pubkey],
      ]
    : [
        ["a", quest.address],
        ["k", String(KIND.QUEST)],
        ["p", quest.pubkey],
      ];
  return { kind: KIND.COMMENT, created_at: nowSeconds(), tags: [...root, ...parentTags], content: content.trim() };
}

export function parseComment(event: NostrEvent): Comment | null {
  if (event.kind !== KIND.COMMENT) return null;
  const questAddress = getTagValue(event, "A");
  if (!questAddress?.startsWith(`${KIND.QUEST}:`)) return null;
  return {
    id: event.id,
    questAddress,
    pubkey: event.pubkey,
    content: event.content,
    parentId: getTagValue(event, "e"),
    createdAt: event.created_at,
  };
}

/* ---------------- Deletion (NIP-09, kind 5) ---------------- */

export function buildDeletionEvent(eventIds: string[], reason = ""): EventTemplate {
  return {
    kind: KIND.DELETION,
    created_at: nowSeconds(),
    tags: eventIds.map((id) => ["e", id]),
    content: reason,
  };
}

export function deletionTargets(event: NostrEvent): string[] {
  return getTags(event, "e")
    .map((t) => t[1])
    .filter(isHex64);
}
