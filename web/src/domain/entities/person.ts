/** Adventurer rank letters, lowest to highest. Also used for quest difficulty. */
export const RANKS = ["F", "E", "D", "C", "B", "A", "S"] as const;
export type Rank = (typeof RANKS)[number];

export const RANK_TITLE: Record<Rank, string> = {
  F: "Novice",
  E: "Apprentice",
  D: "Journeyman",
  C: "Veteran",
  B: "Elite",
  A: "Champion",
  S: "Legend",
};

/** Public identity shown next to listings, comments, applications. */
export interface Person {
  id: string;
  name: string;
  picture?: string;
  level: number;
  rank: Rank;
  reputation: number;
}
