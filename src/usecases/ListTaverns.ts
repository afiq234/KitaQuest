import type { TavernDTO } from "@/models";
import type { Clock } from "./ports";
import type { GuildReadModel } from "./GuildReadModel";
import type { ModerationPolicy } from "./moderation";

/** GET /api/taverns — all taverns with (publicly visible) quest counts. */
export class ListTaverns {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly clock: Clock,
    private readonly moderation?: ModerationPolicy,
  ) {}

  async execute(): Promise<TavernDTO[]> {
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.moderation?.view()]);
    const now = this.clock.now();
    const counts = new Map<string, { total: number; open: number }>();
    for (const record of snapshot.quests()) {
      if (view && !view.isPublic(record.quest.address, record.quest.pubkey)) continue;
      const c = counts.get(record.quest.tavern) ?? { total: 0, open: 0 };
      c.total++;
      if (snapshot.status(record, now) === "open") c.open++;
      counts.set(record.quest.tavern, c);
    }
    return snapshot.tavernList().map((t) => {
      const dto: TavernDTO = {
        address: t.address,
        slug: t.slug,
        name: t.name,
        description: t.description,
        emoji: t.emoji,
        questCount: counts.get(t.address)?.total ?? 0,
        openQuestCount: counts.get(t.address)?.open ?? 0,
      };
      if (t.image) dto.image = t.image;
      return dto;
    });
  }
}
