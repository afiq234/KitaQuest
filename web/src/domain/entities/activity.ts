import type { Person } from "./person";
import type { QuestRef } from "./quest";

export type ActivityType = "quest_posted" | "quest_applied" | "quest_assigned" | "quest_submitted" | "quest_completed" | "comment";

/** One recent happening on the guild's quest board ("forum" feed). */
export interface Activity {
  id: string;
  type: ActivityType;
  actor: Person;
  quest: { ref: QuestRef | null; title: string };
  /** XP earned, for quest_completed */
  xp?: number;
  at: Date;
}
