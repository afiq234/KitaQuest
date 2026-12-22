import { type AdventurerDTO, type MoneyAmount, computeProgress } from "@/models";
import type { GuildSnapshot } from "./GuildSnapshot";

export const RECENT_COMPLETIONS_LIMIT = 10;

/** Builds the AdventurerDTO (profile page / leaderboard row) for any pubkey — works without a profile or activity. */
export function toAdventurerDTO(snapshot: GuildSnapshot, pubkey: string): AdventurerDTO {
  const profile = snapshot.profile(pubkey);
  const stats = snapshot.stats(pubkey);
  const earnings: MoneyAmount[] = [...stats.earnings.entries()]
    .map(([currency, amount]) => ({ currency, amount: Math.round(amount * 100) / 100 }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
  const completed = stats.completions.length;
  const dto: AdventurerDTO = {
    pubkey,
    name: snapshot.displayName(pubkey),
    progress: computeProgress(stats.xp),
    reputation: stats.reputation,
    earnings,
    questsCompleted: completed,
    questsPosted: stats.questsPosted,
    questsInProgress: stats.questsInProgress,
    averageRating: completed > 0 ? Math.round((stats.ratingSum / completed) * 100) / 100 : null,
    recentCompletions: stats.completions.slice(0, RECENT_COMPLETIONS_LIMIT),
  };
  if (profile?.about) dto.about = profile.about;
  if (profile?.picture) dto.picture = profile.picture;
  return dto;
}
