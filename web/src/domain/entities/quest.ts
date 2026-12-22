import type { CategoryRef, QuestType } from "./category";
import type { Moderation } from "./moderation";
import type { Rewards } from "./money";
import type { Person, Rank } from "./person";

export type QuestStatus = "open" | "assigned" | "submitted" | "completed" | "cancelled" | "expired";
export type Difficulty = Rank;
export type VoteDirection = 1 | -1;

/** Stable reference to a quest: who posted it + its id on their feed. */
export interface QuestRef {
  giverId: string;
  slug: string;
}

export interface QuestSummary {
  ref: QuestRef;
  title: string;
  description: string;
  type: QuestType;
  difficulty: Difficulty;
  rewards: Rewards;
  location?: string;
  deadline?: Date;
  createdAt: Date;
  status: QuestStatus;
  giver: Person;
  assignee?: Person;
  category: CategoryRef | null;
  votes: { score: number; up: number; down: number; mine?: VoteDirection };
  viewerApplied: boolean;
  commentCount: number;
  applicantCount: number;
  /** only present for the quest giver and admins */
  moderation?: Moderation;
}

export interface Application {
  id: string;
  author: Person;
  message: string;
  createdAt: Date;
}

export interface Submission {
  id: string;
  author: Person;
  note: string;
  image?: string;
  createdAt: Date;
}

export interface Completion {
  id: string;
  adventurer: Person;
  rewards: Rewards;
  rating: number;
  review: string;
  createdAt: Date;
}

export interface QuestComment {
  id: string;
  author: Person;
  content: string;
  parentId?: string;
  createdAt: Date;
}

export interface QuestDetail extends QuestSummary {
  applications: Application[];
  submission?: Submission;
  completion?: Completion;
  comments: QuestComment[];
}

export type QuestSort = "hot" | "new" | "top" | "rewards";
export type QuestStatusFilter = "open" | "active" | "all";

export interface QuestSearch {
  text?: string;
  category?: string;
  sort?: QuestSort;
  status?: QuestStatusFilter;
  giverId?: string;
  assigneeId?: string;
  limit?: number;
}

export const sameRef = (a: QuestRef, b: QuestRef) => a.giverId === b.giverId && a.slug === b.slug;
