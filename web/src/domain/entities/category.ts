/** A browsable category of quests (a "tavern" on the guild node). */
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  emoji: string;
  questCount: number;
  openQuestCount: number;
}

export type CategoryRef = Pick<Category, "id" | "slug" | "name" | "emoji">;

/** Kind of work, chosen when posting. */
export const QUEST_TYPES = [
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
export type QuestType = (typeof QUEST_TYPES)[number]["id"];
