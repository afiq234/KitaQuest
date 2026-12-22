import { generateSecretKey } from "nostr-tools/pure";
import { GUILD_SCENARIO } from "@/infrastructure/server/demoScenario";
import { deriveNpcKeys } from "@/infrastructure/server/KeyStore";
import { SilentLogger } from "@/infrastructure/server/ConsoleLogger";
import { createHarness } from "./testing/harness";
import { SeedNetwork } from "./SeedNetwork";
import { ListQuests } from "./ListQuests";
import { ListTaverns } from "./ListTaverns";
import { GetLeaderboard } from "./GetLeaderboard";

describe("SeedNetwork", () => {
  it("seeds taverns + a valid demo world exactly once", async () => {
    const h = createHarness();
    const seed = new SeedNetwork({ repo: h.repo, publish: h.publisher, signer: h.crypto, clock: h.clock, logger: new SilentLogger() });
    const node = generateSecretKey();
    const identities = { node, npcs: deriveNpcKeys(node, GUILD_SCENARIO.npcs.length) };

    const first = await seed.execute(GUILD_SCENARIO, identities, { demo: true });
    expect(first).toMatchObject({ tavernsSeeded: true, demoSeeded: true, rejected: 0 });
    const again = await seed.execute(GUILD_SCENARIO, identities, { demo: true });
    expect(again).toMatchObject({ tavernsSeeded: false, demoSeeded: false, published: 0 });

    expect(await new ListTaverns(h.readModel, h.clock).execute()).toHaveLength(5);
    const quests = await new ListQuests(h.readModel, h.clock).execute({ status: "all" });
    expect(quests).toHaveLength(GUILD_SCENARIO.quests.length);
    const statuses = new Set(quests.map((q) => q.status));
    for (const s of ["open", "assigned", "submitted", "completed"]) expect(statuses).toContain(s);
    const [top] = await new GetLeaderboard(h.readModel).execute(10);
    expect(top!.progress.xp).toBeGreaterThan(0);
  });
});
