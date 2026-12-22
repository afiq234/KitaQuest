import type { Money } from "./money";
import type { Rank } from "./person";
import type { QuestRef } from "./quest";

export interface Progress {
  xp: number;
  level: number;
  rank: Rank;
  /** 0–1 progress to the next level */
  fraction: number;
  xpToNext: number;
}

export interface CompletedQuest {
  ref: QuestRef | null;
  title: string;
  xp: number;
  rep: number;
  money?: Money;
  rating: number;
  completedAt: Date;
}

/** Public profile ("seller page"). */
export interface Adventurer {
  id: string;
  name: string;
  about?: string;
  picture?: string;
  progress: Progress;
  reputation: number;
  earnings: Money[];
  questsCompleted: number;
  questsPosted: number;
  questsInProgress: number;
  averageRating: number | null;
  recentCompletions: CompletedQuest[];
}
