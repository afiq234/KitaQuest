import type { AdventurerDTO } from "@/models";
import type { GuildReadModel } from "./GuildReadModel";
import { toAdventurerDTO } from "./AdventurerProjector";

export const MAX_LEADERBOARD_LIMIT = 100;

/** GET /api/leaderboard — by XP, then reputation. */
export class GetLeaderboard {
  constructor(private readonly readModel: GuildReadModel) {}

  async execute(limit = 10): Promise<AdventurerDTO[]> {
    const snapshot = await this.readModel.snapshot();
    return snapshot
      .rankedPubkeys()
      .map((pubkey) => toAdventurerDTO(snapshot, pubkey))
      .sort(
        (a, b) =>
          b.progress.xp - a.progress.xp ||
          b.reputation - a.reputation ||
          b.questsCompleted - a.questsCompleted ||
          a.pubkey.localeCompare(b.pubkey),
      )
      .slice(0, Math.min(Math.max(1, limit), MAX_LEADERBOARD_LIMIT));
  }
}
