import { describe, expect, it } from "vitest";
import type { QuestDetail } from "../entities/quest";
import type { Account } from "../entities/account";
import { availableActions, questRole } from "./questRules";
import { questDraftSchema } from "./questDraft";
import { registrationSchema } from "./accountRules";

const person = (id: string) => ({ id, name: id, level: 1, rank: "F" as const, reputation: 0 });
const account = (personId: string): Account => ({ id: personId, username: personId, displayName: personId, role: "user", personId, createdAt: new Date() });
const quest = (overrides: Partial<QuestDetail> = {}): QuestDetail => ({
  ref: { giverId: "giver", slug: "q1" },
  title: "Carry a sofa",
  description: "Third floor",
  type: "moving",
  difficulty: "D",
  rewards: { xp: 100, rep: 5 },
  createdAt: new Date(),
  status: "open",
  giver: person("giver"),
  category: null,
  votes: { score: 0, up: 0, down: 0 },
  viewerApplied: false,
  commentCount: 0,
  applicantCount: 0,
  applications: [],
  comments: [],
  ...overrides,
});

describe("quest rules", () => {
  it("derives the visitor's role and actions", () => {
    expect(questRole(quest(), null)).toBe("guest");
    expect(availableActions(quest(), account("bob"))).toEqual(["apply"]);
    expect(availableActions(quest({ viewerApplied: true }), account("bob"))).toEqual([]);
    expect(availableActions(quest(), account("giver"))).toEqual(["cancel"]);
    const withApplicant = quest({ applications: [{ id: "a", author: person("bob"), message: "hi", createdAt: new Date() }] });
    expect(availableActions(withApplicant, account("giver"))).toEqual(["assign", "cancel"]);
    expect(availableActions(quest({ status: "assigned", assignee: person("bob") }), account("bob"))).toEqual(["submit"]);
    expect(availableActions(quest({ status: "submitted" }), account("giver"))).toEqual(["complete"]);
  });

  it("does not allow applying to listings awaiting moderation", () => {
    expect(availableActions(quest({ moderation: { status: "pending", flags: [] } }), account("bob"))).toEqual([]);
  });
});

describe("validation", () => {
  const base = { title: "Fix my fan", description: "It wobbles a lot", type: "repairs", difficulty: "F", categoryId: "x", xp: 50, rep: 5, currency: "MYR" } as const;
  it("caps rewards by difficulty", () => {
    expect(questDraftSchema.safeParse(base).success).toBe(true);
    const tooMuch = questDraftSchema.safeParse({ ...base, xp: 51 });
    expect(tooMuch.success).toBe(false);
  });
  it("checks matching passwords", () => {
    const r = registrationSchema.safeParse({ username: "ali", displayName: "Ali", password: "password1", confirmPassword: "password2" });
    expect(r.success).toBe(false);
  });
});
