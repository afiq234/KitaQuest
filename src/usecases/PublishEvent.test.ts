import {
  KIND,
  buildApplicationEvent,
  buildCommentEvent,
  buildCompletionEvent,
  buildDeletionEvent,
  buildProfileEvent,
  buildQuestEvent,
  buildQuestStatusEvent,
  buildSubmissionEvent,
  buildVoteEvent,
  makeAddress,
  parseQuest,
} from "@/models";
import { TokenBucketRateLimiter } from "@/infrastructure/server/TokenBucketRateLimiter";
import { type Harness, createHarness } from "./testing/harness";
import { GetAdventurer } from "./GetAdventurer";
import { GetQuestDetail } from "./GetQuestDetail";
import { GetActivity } from "./GetActivity";

describe("PublishEvent", () => {
  let h: Harness;
  beforeEach(async () => {
    h = createHarness();
    await h.setup();
  });

  it("rejects a bad signature", async () => {
    const giver = h.actor();
    const event = h.sign(buildQuestEvent(h.draft()), giver);
    const res = await h.publisher.execute({ ...event, content: "tampered description text" });
    expect(res).toMatchObject({ ok: false, message: expect.stringMatching(/^invalid: bad signature/) });
  });

  it("rejects malformed input and disallowed kinds", async () => {
    expect((await h.publisher.execute({ hello: "world" })).message).toMatch(/^invalid: malformed/);
    const res = await h.publish({ kind: 1, created_at: 0, tags: [], content: "gm" }, h.actor());
    expect(res.message).toMatch(/^blocked: kind 1/);
  });

  it("rejects events too far in the future", async () => {
    const res = await h.publish(buildProfileEvent({ name: "Time Traveller" }), h.actor(), h.clock.now() + 3600);
    expect(res.message).toMatch(/future/);
  });

  it("requires an existing tavern for quests", async () => {
    const res = await h.publish(buildQuestEvent(h.draft({ tavern: makeAddress(KIND.TAVERN, h.keeper.pubkey, "nope") })), h.actor());
    expect(res).toMatchObject({ ok: false, message: "invalid: tavern not found" });
  });

  it("rejects a stale addressable version", async () => {
    const giver = h.actor();
    const quest = await h.postQuest(giver, {}, "fan");
    const older = buildQuestEvent(h.draft({ title: "Older title here" }), { dTag: "fan" });
    const res = await h.publish(older, giver, quest.createdAt - 100);
    expect(res).toMatchObject({ ok: false, message: "duplicate: have newer version" });
  });

  it("accepts an exact duplicate as ok", async () => {
    const event = h.sign(buildProfileEvent({ name: "Ah Seng" }), h.actor());
    expect((await h.publisher.execute(event)).ok).toBe(true);
    expect(await h.publisher.execute(event)).toMatchObject({ ok: true, message: expect.stringMatching(/^duplicate:/) });
  });

  it("rejects applying twice and applying to your own quest", async () => {
    const giver = h.actor();
    const adventurer = h.actor();
    const quest = await h.postQuest(giver);
    expect((await h.publish(buildApplicationEvent(quest, "Me!"), adventurer)).ok).toBe(true);
    expect(await h.publish(buildApplicationEvent(quest, "Me again!"), adventurer)).toMatchObject({
      ok: false,
      message: "duplicate: already applied",
    });
    expect((await h.publish(buildApplicationEvent(quest, "Self"), giver)).message).toMatch(/own quest/);
  });

  it("rejects applications to non-open quests", async () => {
    const giver = h.actor();
    const quest = await h.postQuest(giver, { deadline: h.clock.now() + 10 });
    h.clock.advance(100);
    expect((await h.publish(buildApplicationEvent(quest, "late"), h.actor())).message).toBe("blocked: quest is expired");
  });

  it("only allows assigning applicants (and never yourself)", async () => {
    const giver = h.actor();
    const stranger = h.actor();
    const quest = await h.postQuest(giver);
    expect((await h.publish(buildQuestStatusEvent(quest, "assigned", stranger.pubkey, h.clock.now() + 1), giver)).message).toMatch(
      /has not applied/,
    );
    expect((await h.publish(buildQuestStatusEvent(quest, "assigned", giver.pubkey, h.clock.now() + 1), giver)).message).toMatch(
      /yourself/,
    );
  });

  it("locks rewards once assigned", async () => {
    const giver = h.actor();
    const adventurer = h.actor();
    const quest = await h.postQuest(giver);
    await h.publish(buildApplicationEvent(quest, "pick me"), adventurer);
    const assignedEvent = h.sign(buildQuestStatusEvent(quest, "assigned", adventurer.pubkey, h.clock.now() + 1), giver);
    expect((await h.publisher.execute(assignedEvent)).ok).toBe(true);
    const assigned = parseQuest(assignedEvent)!;
    const richer = buildQuestEvent(
      { ...h.draft(), rewards: { xp: 200, rep: 15 } },
      { dTag: assigned.dTag, status: "assigned", assignee: adventurer.pubkey },
    );
    expect((await h.publish(richer, giver)).message).toMatch(/rewards cannot change/);
  });

  it("rejects a submission by someone other than the assignee", async () => {
    const giver = h.actor();
    const adventurer = h.actor();
    const other = h.actor();
    const quest = await h.postQuest(giver);
    await h.publish(buildApplicationEvent(quest, "pick me"), adventurer);
    await h.publish(buildApplicationEvent(quest, "or me"), other);
    await h.publish(buildQuestStatusEvent(quest, "assigned", adventurer.pubkey, h.clock.now() + 1), giver);
    expect((await h.publish(buildSubmissionEvent(quest, "done!"), other)).message).toMatch(/only the assigned adventurer/);
  });

  describe("completion receipts", () => {
    async function assignedQuest() {
      const giver = h.actor();
      const adventurer = h.actor();
      const posted = await h.postQuest(giver);
      await h.publish(buildApplicationEvent(posted, "pick me"), adventurer);
      const ev = h.sign(buildQuestStatusEvent(posted, "assigned", adventurer.pubkey, h.clock.now() + 1), giver);
      await h.publisher.execute(ev);
      return { giver, adventurer, quest: parseQuest(ev)! };
    }

    it("rejects a completion by anyone but the quest giver", async () => {
      const { adventurer, quest } = await assignedQuest();
      const res = await h.publish(buildCompletionEvent(quest, adventurer.pubkey, 5, "I did great"), adventurer);
      expect(res.message).toMatch(/only the quest giver/);
    });

    it("rejects a completion with inflated rewards", async () => {
      const { giver, adventurer, quest } = await assignedQuest();
      const inflated = { ...quest, rewards: { ...quest.rewards, xp: quest.rewards.xp + 1000 } };
      const res = await h.publish(buildCompletionEvent(inflated, adventurer.pubkey, 5, "wow"), giver);
      expect(res.message).toMatch(/rewards must match/);
    });

    it("rejects a completion naming someone else", async () => {
      const { giver, quest } = await assignedQuest();
      const res = await h.publish(buildCompletionEvent(quest, h.actor().pubkey, 5, "wow"), giver);
      expect(res.message).toMatch(/assigned adventurer/);
    });
  });

  it("requires an existing quest for votes and comments", async () => {
    const ghost = { address: makeAddress(KIND.QUEST, h.actor().pubkey, "ghost"), pubkey: h.actor().pubkey };
    expect((await h.publish(buildVoteEvent(ghost, 1), h.actor())).message).toBe("invalid: quest not found");
    expect((await h.publish(buildCommentEvent(ghost, "hello"), h.actor())).message).toBe("invalid: quest not found");
  });

  it("rate-limits per pubkey", async () => {
    const limited = createHarness({ limits: { events: new TokenBucketRateLimiter(2, 60, { now: () => 0 }) } });
    const who = limited.actor();
    expect((await limited.publish(buildProfileEvent({ name: "Spammy" }), who)).ok).toBe(true);
    expect((await limited.publish(buildProfileEvent({ name: "Spammy 2" }), who)).ok).toBe(true);
    expect((await limited.publish(buildProfileEvent({ name: "Spammy 3" }), who)).message).toMatch(/^rate-limited:/);
  });

  it("removes a deleted vote but keeps completion receipts permanent", async () => {
    const giver = h.actor();
    const voter = h.actor();
    const quest = await h.postQuest(giver);
    const vote = h.sign(buildVoteEvent(quest, 1), voter);
    await h.publisher.execute(vote);
    expect((await h.publish(buildDeletionEvent([vote.id]), voter)).ok).toBe(true);
    const detail = await new GetQuestDetail(h.readModel, h.clock).execute({ pubkey: giver.pubkey, dTag: quest.dTag, viewer: voter.pubkey });
    expect(detail).toMatchObject({ score: 0, upvotes: 0 });
    expect(detail?.myVote).toBeUndefined();
  });

  it("runs a full lifecycle: completed status, XP and level for the adventurer", async () => {
    const giver = h.actor();
    const adventurer = h.actor();
    await h.publish(buildProfileEvent({ name: "Danish" }), adventurer);
    const posted = await h.postQuest(giver, { difficulty: "B", rewards: { xp: 500, rep: 30, money: { amount: 80, currency: "MYR" } } });
    expect((await h.publish(buildApplicationEvent(posted, "On my way"), adventurer)).ok).toBe(true);

    const assignEv = h.sign(buildQuestStatusEvent(posted, "assigned", adventurer.pubkey, h.clock.now() + 1), giver);
    expect((await h.publisher.execute(assignEv)).ok).toBe(true);
    const quest = parseQuest(assignEv)!;
    expect((await h.publish(buildSubmissionEvent(quest, "Balanced all fans"), adventurer)).ok).toBe(true);

    const getDetail = new GetQuestDetail(h.readModel, h.clock);
    expect((await getDetail.execute({ pubkey: giver.pubkey, dTag: quest.dTag }))?.status).toBe("submitted");

    const receipt = h.sign(buildCompletionEvent(quest, adventurer.pubkey, 5, "Brilliant"), giver);
    expect((await h.publisher.execute(receipt)).ok).toBe(true);
    // can't complete twice, can't edit afterwards, can't delete the receipt
    expect((await h.publish(buildCompletionEvent(quest, adventurer.pubkey, 4, "again"), giver)).message).toMatch(/already completed/);
    expect((await h.publish(buildQuestStatusEvent(quest, "cancelled", undefined, h.clock.now() + 5), giver)).message).toMatch(
      /already completed/,
    );
    expect((await h.publish(buildDeletionEvent([receipt.id]), giver)).message).toMatch(/permanent/);

    const detail = await getDetail.execute({ pubkey: giver.pubkey, dTag: quest.dTag });
    expect(detail).toMatchObject({
      status: "completed",
      createdAt: posted.createdAt,
      updatedAt: quest.createdAt,
      completion: { rating: 5, adventurer: { name: "Danish", level: 3 } },
    });

    const hero = await new GetAdventurer(h.readModel).execute(adventurer.pubkey);
    expect(hero).toMatchObject({
      name: "Danish",
      progress: { xp: 500, level: 3, rank: "E" },
      reputation: 32, // 30 + rating bonus (5 → +2)
      earnings: [{ amount: 80, currency: "MYR" }],
      questsCompleted: 1,
      averageRating: 5,
    });
    const patron = await new GetAdventurer(h.readModel).execute(giver.pubkey);
    expect(patron).toMatchObject({ questsPosted: 1, reputation: 3, progress: { xp: 0, level: 1 } });

    const activity = await new GetActivity(h.readModel).execute(20);
    expect(activity.map((a) => a.type)).toEqual([
      "quest_completed",
      "quest_submitted",
      "quest_assigned",
      "quest_applied",
      "quest_posted",
    ]);
    expect(activity[0]).toMatchObject({ xp: 500, actor: { pubkey: adventurer.pubkey } });
  });
});
