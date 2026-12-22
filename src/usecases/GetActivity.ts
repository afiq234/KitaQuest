import type { ActivityDTO, ActivityType } from "@/models";
import type { GuildReadModel } from "./GuildReadModel";
import type { ModerationPolicy } from "./moderation";

export const MAX_ACTIVITY_LIMIT = 100;

/** GET /api/activity — recent guild happenings, newest first. */
export class GetActivity {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly moderation?: ModerationPolicy,
  ) {}

  async execute(limit = 20): Promise<ActivityDTO[]> {
    const [snapshot, view] = await Promise.all([this.readModel.snapshot(), this.moderation?.view()]);
    const items: ActivityDTO[] = [];

    for (const { quest, versions, thread } of snapshot.quests()) {
      if (view && !view.isPublic(quest.address, quest.pubkey)) continue;
      const push = (id: string, type: ActivityType, actor: string, at: number, xp?: number) => {
        const item: ActivityDTO = {
          id,
          type,
          actor: snapshot.author(actor),
          questAddress: quest.address,
          questTitle: quest.title,
          at,
        };
        if (xp !== undefined) item.xp = xp;
        items.push(item);
      };

      const first = versions[0] ?? quest;
      push(first.id, "quest_posted", quest.pubkey, first.createdAt);

      // an assignment is any version whose assignee differs from the previous version's
      let previousAssignee: string | undefined;
      for (const version of versions) {
        if (version.postedStatus === "assigned" && version.assignee && version.assignee !== previousAssignee)
          push(version.id, "quest_assigned", version.assignee, version.createdAt);
        previousAssignee = version.postedStatus === "assigned" ? version.assignee : undefined;
      }

      for (const a of thread.applications) push(a.id, "quest_applied", a.pubkey, a.createdAt);
      if (thread.submission) push(thread.submission.id, "quest_submitted", thread.submission.pubkey, thread.submission.createdAt);
      if (thread.completion) {
        const c = thread.completion;
        push(c.id, "quest_completed", c.adventurer, c.createdAt, c.rewards.xp);
      }
      for (const c of thread.comments) push(c.id, "comment", c.pubkey, c.createdAt);
    }

    return items
      .sort((a, b) => b.at - a.at || a.id.localeCompare(b.id))
      .slice(0, Math.min(Math.max(1, limit), MAX_ACTIVITY_LIMIT));
  }
}
