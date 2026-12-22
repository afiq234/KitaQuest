import { buildApplicationEvent, buildQuestStatusEvent, buildVoteEvent } from "@/models";
import { type Harness, createHarness } from "./testing/harness";
import { ListQuests, hotRank } from "./ListQuests";
import { ListTaverns } from "./ListTaverns";

describe("ListQuests", () => {
  let h: Harness;
  let list: ListQuests;
  beforeEach(async () => {
    h = createHarness();
    await h.setup();
    list = new ListQuests(h.readModel, h.clock);
  });

  async function world() {
    const giver = h.actor();
    const voters = [h.actor(), h.actor(), h.actor()];
    const old = await h.postQuest(giver, { title: "Old but popular quest" }, "old");
    h.clock.advance(3600 * 24);
    const fresh = await h.postQuest(giver, { title: "Fresh quest nobody saw", rewards: { xp: 10, rep: 1 } }, "fresh");
    const rich = await h.postQuest(
      giver,
      { title: "Rich quest with money", difficulty: "C", rewards: { xp: 300, rep: 20, money: { amount: 200, currency: "MYR" } } },
      "rich",
    );
    const cancelled = await h.postQuest(giver, { title: "Cancelled quest here" }, "cancelled");
    await h.publish(buildQuestStatusEvent(cancelled, "cancelled", undefined, h.clock.now() + 1), giver);
    const expiring = await h.postQuest(giver, { title: "Expiring quest soon", deadline: h.clock.now() + 60 }, "expiring");
    const assigned = await h.postQuest(giver, { title: "Assigned quest busy" }, "assigned");
    await h.publish(buildApplicationEvent(assigned, "me"), voters[0]!);
    await h.publish(buildQuestStatusEvent(assigned, "assigned", voters[0]!.pubkey, h.clock.now() + 1), giver);

    for (const v of voters) await h.publish(buildVoteEvent(old, 1), v);
    await h.publish(buildVoteEvent(rich, -1), voters[0]!);
    // a later vote by the same voter replaces the earlier one
    await h.publish(buildVoteEvent(rich, 1), voters[0]!);
    h.clock.advance(120); // expiring is now past its deadline
    return { giver, voters, old, fresh, rich, cancelled, expiring, assigned };
  }

  it("filters by effective status (active by default)", async () => {
    await world();
    const titles = async (status?: "open" | "active" | "all") =>
      (await list.execute({ status, sort: "new" })).map((q) => q.title).sort();
    expect(await titles()).toEqual(["Assigned quest busy", "Fresh quest nobody saw", "Old but popular quest", "Rich quest with money"]);
    expect(await titles("open")).toEqual(["Fresh quest nobody saw", "Old but popular quest", "Rich quest with money"]);
    const all = await list.execute({ status: "all" });
    expect(all).toHaveLength(6);
    expect(Object.fromEntries(all.map((q) => [q.dTag, q.status]))).toMatchObject({
      cancelled: "cancelled",
      expiring: "expired",
      assigned: "assigned",
      old: "open",
    });
  });

  it("sorts by new, top, rewards and hot", async () => {
    await world();
    const order = async (sort: "new" | "top" | "rewards" | "hot") =>
      (await list.execute({ sort, status: "open" })).map((q) => q.dTag);
    expect((await order("new"))[2]).toBe("old");
    expect(await order("top")).toEqual(["old", "rich", "fresh"]);
    expect((await order("rewards"))[0]).toBe("rich");
    const hot = await list.execute({ sort: "hot", status: "open" });
    for (let i = 1; i < hot.length; i++) expect(hotRank(hot[i - 1]!)).toBeGreaterThanOrEqual(hotRank(hot[i]!));
  });

  it("fills viewer fields, votes and filters by author/assignee/search/tavern", async () => {
    const { voters, giver } = await world();
    const cards = await list.execute({ status: "all", viewer: voters[0]!.pubkey });
    const byTag = Object.fromEntries(cards.map((c) => [c.dTag, c]));
    expect(byTag.old).toMatchObject({ score: 3, upvotes: 3, myVote: { direction: 1 }, viewerApplied: false });
    expect(byTag.rich).toMatchObject({ score: 1, upvotes: 1, downvotes: 0 });
    expect(byTag.assigned).toMatchObject({ viewerApplied: true, applicantCount: 1, assignee: { pubkey: voters[0]!.pubkey } });
    expect(byTag.old!.tavern).toMatchObject({ slug: "general", name: "The Rusty Tankard" });

    expect(await list.execute({ status: "all", author: giver.pubkey })).toHaveLength(6);
    expect((await list.execute({ status: "all", assignee: voters[0]!.pubkey })).map((c) => c.dTag)).toEqual(["assigned"]);
    expect((await list.execute({ search: "MONEY" })).map((c) => c.dTag)).toEqual(["rich"]);
    expect(await list.execute({ tavern: "nowhere" })).toEqual([]);
    expect(await list.execute({ limit: 2 })).toHaveLength(2);
  });

  it("counts quests per tavern", async () => {
    await world();
    const [tavern] = await new ListTaverns(h.readModel, h.clock).execute();
    expect(tavern).toMatchObject({ slug: "general", questCount: 6, openQuestCount: 3 });
  });
});
