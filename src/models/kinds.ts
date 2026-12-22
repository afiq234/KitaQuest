/**
 * Event kinds used by the KitaQuest network.
 * Standard NIPs where they exist; 30500 / 1501-1503 are KitaQuest-specific
 * (placeholders — confirm they are unused in the NIPs registry before a public launch).
 */
export const KIND = {
  /** NIP-01 profile metadata (replaceable) */
  PROFILE: 0,
  /** NIP-09 deletion request */
  DELETION: 5,
  /** NIP-25 reaction — used as up/down vote ("+" / "-") */
  REACTION: 7,
  /** NIP-22 comment — "tavern talk" under a quest */
  COMMENT: 1111,
  /** KitaQuest: an adventurer applies to a quest */
  QUEST_APPLICATION: 1501,
  /** KitaQuest: the assigned adventurer submits proof of work */
  QUEST_SUBMISSION: 1502,
  /** KitaQuest: the quest giver confirms completion (the reward receipt) */
  QUEST_COMPLETION: 1503,
  /** KitaQuest: the quest itself (addressable, status updated by its author) */
  QUEST: 30500,
  /** NIP-72 community — a "tavern" (guild) */
  TAVERN: 34550,
} as const;

export type KitaKind = (typeof KIND)[keyof typeof KIND];

export const ALLOWED_KINDS: ReadonlySet<number> = new Set(Object.values(KIND));
