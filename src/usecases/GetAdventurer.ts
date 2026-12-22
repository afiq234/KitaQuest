import type { AdventurerDTO } from "@/models";
import type { GuildReadModel } from "./GuildReadModel";
import { toAdventurerDTO } from "./AdventurerProjector";

/** GET /api/adventurers/:pubkey */
export class GetAdventurer {
  constructor(private readonly readModel: GuildReadModel) {}

  async execute(pubkey: string): Promise<AdventurerDTO> {
    return toAdventurerDTO(await this.readModel.snapshot(), pubkey);
  }
}
