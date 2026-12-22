import { z } from "zod";
import { QUEST_TYPES, type QuestType } from "../entities/category";
import { CURRENCIES } from "../entities/money";
import { RANKS, type Rank } from "../entities/person";

/** Upper bounds for rewards per difficulty (keeps XP farming in check). Mirrors the guild node rules. */
export const REWARD_CAPS: Record<Rank, { xp: number; rep: number }> = {
  F: { xp: 50, rep: 5 },
  E: { xp: 100, rep: 10 },
  D: { xp: 200, rep: 15 },
  C: { xp: 350, rep: 20 },
  B: { xp: 500, rep: 30 },
  A: { xp: 800, rep: 40 },
  S: { xp: 1200, rep: 50 },
};

const typeIds = QUEST_TYPES.map((t) => t.id) as [QuestType, ...QuestType[]];
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

export const questDraftSchema = z
  .object({
    title: z.string().trim().min(5, "Title needs at least 5 characters").max(120, "Title is too long"),
    description: z.string().trim().min(10, "Describe the quest in at least 10 characters").max(4000),
    type: z.enum(typeIds),
    difficulty: z.enum(RANKS),
    categoryId: z.string().min(1, "Choose a category"),
    xp: z.number().int("XP must be a whole number").min(0),
    rep: z.number().int("Reputation must be a whole number").min(0),
    moneyAmount: z.number().positive().max(1_000_000).optional(),
    currency: z.enum(CURRENCIES),
    item: optionalText(80),
    location: optionalText(120),
    deadline: z.date().optional(),
  })
  .superRefine((d, ctx) => {
    const cap = REWARD_CAPS[d.difficulty];
    if (d.xp > cap.xp) ctx.addIssue({ code: "custom", path: ["xp"], message: `Max ${cap.xp} XP for difficulty ${d.difficulty}` });
    if (d.rep > cap.rep) ctx.addIssue({ code: "custom", path: ["rep"], message: `Max ${cap.rep} reputation for difficulty ${d.difficulty}` });
    if (d.deadline && d.deadline.getTime() < Date.now())
      ctx.addIssue({ code: "custom", path: ["deadline"], message: "Deadline must be in the future" });
  });

export type QuestDraft = z.infer<typeof questDraftSchema>;
export type QuestDraftInput = z.input<typeof questDraftSchema>;
