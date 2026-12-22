import { z } from "zod";
import { KIND, type ModerationDTO, makeAddress } from "@/models";
import type { Account, Clock, ModerationRepository } from "../ports";
import { forbidden, invalid, notFound } from "../errors";
import type { GuildReadModel } from "../GuildReadModel";
import { toModerationDTO } from "./ModerationPolicy";

export const reviewSchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approve") }),
  z.object({ decision: z.literal("reject"), reason: z.string().trim().min(3, "Give a reason (at least 3 characters)").max(300) }),
]);
export type ReviewInput = z.infer<typeof reviewSchema>;

/** POST /api/admin/moderation/:pubkey/:dTag — approve or reject a quest listing (admin only). */
export class ReviewQuest {
  constructor(
    private readonly readModel: GuildReadModel,
    private readonly repo: ModerationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(reviewer: Account, ref: { pubkey: string; dTag: string }, input: unknown): Promise<ModerationDTO> {
    if (reviewer.role !== "admin") throw forbidden("Only admins can moderate listings");
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) throw invalid(parsed.error.issues[0]?.message ?? "Invalid review");

    const address = makeAddress(KIND.QUEST, ref.pubkey, ref.dTag);
    const snapshot = await this.readModel.snapshot();
    if (!snapshot.quest(address)) throw notFound("Quest not found");

    const existing = await this.repo.get(address);
    const now = this.clock.now();
    const record = {
      address,
      pubkey: ref.pubkey,
      flags: existing?.flags ?? [],
      createdAt: existing?.createdAt ?? now,
      status: parsed.data.decision === "approve" ? ("approved" as const) : ("rejected" as const),
      reason: parsed.data.decision === "reject" ? parsed.data.reason : undefined,
      reviewedBy: reviewer.username,
      reviewedAt: now,
    };
    await this.repo.save(record);
    return toModerationDTO(record);
  }
}
