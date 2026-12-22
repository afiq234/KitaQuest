import type { ModerationItemDTO, ModerationStatusDTO } from "@/models";
import type { Clock } from "../ports";
import type { GuildReadModel } from "../GuildReadModel";
import { QuestProjector } from "../QuestProjector";
import type { ModerationPolicy } from "./ModerationPolicy";

/** GET /api/admin/moderation — quests by moderation status (admin only). */
export class ListModerationQueue {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly policy: ModerationPolicy,
    private readonly clock: Clock,
  ) {}

  async execute(status: ModerationStatusDTO, limit = 100): Promise<ModerationItemDTO[]> {
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.policy.view()]);
    const projector = new QuestProjector(snapshot);
    const now = this.clock.now();
    const items: ModerationItemDTO[] = [];
    for (const record of snapshot.quests()) {
      const moderation = view.resolve(record.quest.address, record.quest.pubkey);
      if (moderation.status !== status) continue;
      items.push({ quest: { ...projector.card(record, now), moderation }, moderation });
    }
    // oldest pending first (a queue); otherwise most recently reviewed first
    items.sort((a, b) =>
      status === "pending"
        ? a.quest.createdAt - b.quest.createdAt
        : (b.moderation.reviewedAt ?? b.quest.createdAt) - (a.moderation.reviewedAt ?? a.quest.createdAt),
    );
    return items.slice(0, limit);
  }

  async counts(): Promise<Record<ModerationStatusDTO, number>> {
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.policy.view()]);
    const counts: Record<ModerationStatusDTO, number> = { pending: 0, approved: 0, rejected: 0 };
    for (const { quest } of snapshot.quests()) counts[view.resolve(quest.address, quest.pubkey).status]++;
    return counts;
  }
}
