import { finalizeEvent, generateSecretKey, getPublicKey } from "nostr-tools/pure";
import {
  buildQuestEvent,
  buildQuestStatusEvent,
  computeProgress,
  levelForXp,
  matchFilter,
  parseQuest,
  projectProgress,
  validateEventShape,
  xpForLevel,
  type QuestDraft,
} from "./index";

const tavern = `34550:${"a".repeat(64)}:general`;
const draft: QuestDraft = {
  title: "Carry a sofa upstairs",
  description: "Third floor, no lift. About an hour.",
  category: "moving",
  difficulty: "D",
  tavern,
  rewards: { xp: 150, rep: 10, money: { amount: 30, currency: "MYR" }, item: "Lunch" },
  location: "Bangsar",
};

describe("progression", () => {
  it("maps xp to levels", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(300)).toBe(3);
    expect(xpForLevel(4)).toBe(600);
  });
  it("computes rank and ratio", () => {
    const p = computeProgress(200);
    expect(p.level).toBe(2);
    expect(p.rank).toBe("F");
    expect(p.ratio).toBeCloseTo(0.5);
    expect(computeProgress(xpForLevel(10)).rank).toBe("B");
  });
  it("projects level ups", () => {
    const proj = projectProgress(250, 400);
    expect(proj.levelsGained).toBe(2);
  });
});

describe("quest events", () => {
  const sk = generateSecretKey();
  const pk = getPublicKey(sk);

  it("round-trips a quest", () => {
    const ev = finalizeEvent(buildQuestEvent(draft, { dTag: "q1" }), sk);
    expect(validateEventShape(ev)).toEqual({ ok: true });
    const q = parseQuest(ev)!;
    expect(q.address).toBe(`30500:${pk}:q1`);
    expect(q.rewards).toEqual(draft.rewards);
    expect(q.postedStatus).toBe("open");
  });

  it("rejects rewards above the difficulty cap", () => {
    const ev = finalizeEvent(buildQuestEvent({ ...draft, difficulty: "F", rewards: { xp: 500, rep: 1 } }), sk);
    expect(validateEventShape(ev).ok).toBe(false);
  });

  it("assigns via status event", () => {
    const q = parseQuest(finalizeEvent(buildQuestEvent(draft, { dTag: "q2" }), sk))!;
    const assigned = parseQuest(finalizeEvent(buildQuestStatusEvent(q, "assigned", "b".repeat(64)), sk))!;
    expect(assigned.postedStatus).toBe("assigned");
    expect(assigned.assignee).toBe("b".repeat(64));
    expect(assigned.dTag).toBe("q2");
  });

  it("matches tag filters", () => {
    const ev = finalizeEvent(buildQuestEvent(draft), sk);
    expect(matchFilter({ kinds: [30500], "#t": ["moving"] }, ev)).toBe(true);
    expect(matchFilter({ kinds: [30500], "#t": ["pets"] }, ev)).toBe(false);
  });
});
