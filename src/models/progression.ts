/**
 * Adventurer progression rules: XP → level → rank, reputation.
 * Pure functions shared by server (read models) and client (previews).
 */

export const RANKS = ["F", "E", "D", "C", "B", "A", "S"] as const;
export type Rank = (typeof RANKS)[number];

/** Minimum level for each rank. */
export const RANK_MIN_LEVEL: Record<Rank, number> = { F: 1, E: 3, D: 5, C: 7, B: 10, A: 15, S: 20 };

export const RANK_TITLE: Record<Rank, string> = {
  F: "Wanderer",
  E: "Apprentice",
  D: "Journeyman",
  C: "Adept",
  B: "Veteran",
  A: "Champion",
  S: "Legend",
};

/** Total XP required to reach `level` (level 1 = 0 XP, 2 = 100, 3 = 300, 4 = 600 …). */
export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return 50 * l * (l - 1);
}

export function levelForXp(xp: number): number {
  const safe = Math.max(0, xp);
  let level = Math.floor((1 + Math.sqrt(1 + (4 * safe) / 50)) / 2);
  // guard against floating point edge cases
  while (xpForLevel(level + 1) <= safe) level++;
  while (level > 1 && xpForLevel(level) > safe) level--;
  return Math.max(1, level);
}

export function rankForLevel(level: number): Rank {
  let rank: Rank = "F";
  for (const r of RANKS) if (level >= RANK_MIN_LEVEL[r]) rank = r;
  return rank;
}

export interface Progress {
  xp: number;
  level: number;
  rank: Rank;
  title: string;
  /** XP total at which the current level started */
  levelStartXp: number;
  /** XP total needed for the next level */
  nextLevelXp: number;
  /** XP earned inside the current level */
  xpIntoLevel: number;
  /** 0..1 progress towards next level */
  ratio: number;
}

export function computeProgress(xp: number): Progress {
  const level = levelForXp(xp);
  const rank = rankForLevel(level);
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpIntoLevel = xp - levelStartXp;
  return {
    xp,
    level,
    rank,
    title: RANK_TITLE[rank],
    levelStartXp,
    nextLevelXp,
    xpIntoLevel,
    ratio: Math.min(1, Math.max(0, xpIntoLevel / (nextLevelXp - levelStartXp))),
  };
}

export interface ProgressProjection {
  before: Progress;
  after: Progress;
  levelsGained: number;
  rankChanged: boolean;
}

/** "If you complete this quest…" preview. */
export function projectProgress(currentXp: number, gainedXp: number): ProgressProjection {
  const before = computeProgress(currentXp);
  const after = computeProgress(currentXp + Math.max(0, gainedXp));
  return {
    before,
    after,
    levelsGained: after.level - before.level,
    rankChanged: after.rank !== before.rank,
  };
}

/** Reputation earned by the adventurer from one completion: reward rep + rating bonus (rating 1..5 → -2..+2). */
export function reputationFromCompletion(rewardRep: number, rating: number): number {
  return rewardRep + (Math.min(5, Math.max(1, Math.round(rating))) - 3);
}

/** Reputation a quest giver ("patron") earns for every quest they see through to completion. */
export const PATRON_REPUTATION_PER_COMPLETION = 3;
