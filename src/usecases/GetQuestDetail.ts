import { type QuestDetailDTO, KIND, makeAddress } from "@/models";
import type { Clock } from "./ports";
import type { GuildReadModel } from "./GuildReadModel";
import { QuestProjector } from "./QuestProjector";
import type { ModerationPolicy } from "./moderation";

/**
 * GET /api/quests/:pubkey/:dTag — returns null when the quest does not exist
 * or is not approved yet (unless the viewer is its giver or an admin).
 */
export class GetQuestDetail {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly clock: Clock,
    private readonly moderation?: ModerationPolicy,
  ) {}

  /** `requester` / `admin` describe the authenticated caller (never taken from the query string). */
  async execute(input: { pubkey: string; dTag: string; viewer?: string; requester?: string; admin?: boolean }): Promise<QuestDetailDTO | null> {
    const address = makeAddress(KIND.QUEST, input.pubkey, input.dTag);
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.moderation?.view()]);
    const record = snapshot.quest(address);
    if (!record) return null;
    const privileged = input.admin === true || (input.requester !== undefined && input.requester === record.quest.pubkey);
    const moderation = view?.resolve(address, record.quest.pubkey);
    if (moderation && moderation.status !== "approved" && !privileged) return null;
    const detail = new QuestProjector(snapshot).detail(record, this.clock.now(), input.viewer);
    if (moderation && privileged) detail.moderation = moderation;
    return detail;
  }
}
