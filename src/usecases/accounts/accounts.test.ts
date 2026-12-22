import { describe, expect, it } from "vitest";
import { SqliteAppStore } from "@/infrastructure/server/SqliteAppStore";
import { NodeSecrets } from "@/infrastructure/server/NodeSecrets";
import { KeywordContentScreener } from "@/infrastructure/server/KeywordContentScreener";
import { SilentLogger } from "@/infrastructure/server/ConsoleLogger";
import { createHarness } from "../testing/harness";
import { AuthenticateSession, EnsureAdminAccount, LoginAccount, RegisterAccount } from ".";
import { ListModerationQueue, ModerationIntake, ModerationPolicy, ReviewQuest } from "../moderation";
import { QuestCommands } from "../commands";
import { ListQuests } from "../ListQuests";
import { GetQuestDetail } from "../GetQuestDetail";
import type { Account } from "../ports";

async function setupGuild(mode: "manual" | "auto" = "manual") {
  const h = createHarness();
  await h.setup();
  const store = SqliteAppStore.inMemory();
  const secrets = new NodeSecrets();
  const screener = new KeywordContentScreener();
  const logger = new SilentLogger();
  const policy = new ModerationPolicy(store.moderation, new Set([h.keeper.pubkey]));
  const intake = new ModerationIntake({ bus: h.bus, repo: store.moderation, policy, screener, clock: h.clock, logger, mode });
  const sessionDeps = { sessions: store.sessions, secrets, clock: h.clock };
  const register = new RegisterAccount({ ...sessionDeps, accounts: store.accounts, signer: h.crypto, publish: h.publisher, logger });
  const commands = new QuestCommands({ publish: h.publisher, signer: h.crypto, readModel: h.readModel, moderation: policy, screener, clock: h.clock });
  const auth = new AuthenticateSession(store.sessions, store.accounts, h.clock);
  const account = async (username: string): Promise<Account> => {
    const { token } = await register.execute({ username, password: "password123", displayName: username });
    h.clock.advance(1);
    return (await auth.execute(token))!;
  };
  await new EnsureAdminAccount(store.accounts, register, logger).execute({ username: "admin", password: "admin12345" });
  const admin = (await store.accounts.findByUsername("admin"))!;
  return {
    h,
    store,
    intake,
    register,
    commands,
    auth,
    account,
    admin,
    login: new LoginAccount({ ...sessionDeps, accounts: store.accounts }),
    list: new ListQuests(h.readModel, h.clock, policy),
    detail: new GetQuestDetail(h.readModel, h.clock, policy),
    queue: new ListModerationQueue(h.readModel, policy, h.clock),
    review: new ReviewQuest(h.readModel, store.moderation, h.clock),
  };
}

describe("accounts", () => {
  it("registers, logs in and resolves sessions", async () => {
    const g = await setupGuild();
    const result = await g.register.execute({ username: "Siti_99", password: "password123", displayName: "Siti" });
    expect(result.account).toMatchObject({ username: "siti_99", role: "user", displayName: "Siti" });
    expect(result.account).not.toHaveProperty("secretKeyHex");
    await expect(g.register.execute({ username: "siti_99", password: "password123", displayName: "Other" })).rejects.toThrow(/taken/);
    await expect(g.login.execute({ username: "siti_99", password: "wrong-password" })).rejects.toThrow(/Wrong username/);
    const login = await g.login.execute({ username: "SITI_99", password: "password123" });
    expect((await g.auth.execute(login.token))?.username).toBe("siti_99");
    await g.auth.logout(login.token);
    expect(await g.auth.execute(login.token)).toBeUndefined();
    expect(g.admin.role).toBe("admin");
  });
});

describe("moderation flow", () => {
  it("keeps new quests pending until an admin approves them", async () => {
    const g = await setupGuild();
    const ali = await g.account("ali");
    const ref = await g.commands.postQuest(ali, g.h.draft());
    await g.intake.idle();

    expect(await g.list.execute({})).toHaveLength(0);
    const own = await g.list.execute({ author: ali.pubkey }, ali.pubkey);
    expect(own[0]?.moderation?.status).toBe("pending");
    expect(await g.detail.execute({ ...ref })).toBeNull();
    expect((await g.detail.execute({ ...ref, admin: true }))?.moderation?.status).toBe("pending");

    const bob = await g.account("bob");
    await expect(g.commands.apply(bob, ref, { message: "I can help" })).rejects.toThrow(/not found/i);

    const [item] = await g.queue.execute("pending");
    expect(item?.quest.dTag).toBe(ref.dTag);
    await expect(g.review.execute(bob, ref, { decision: "approve" })).rejects.toThrow(/admins/i);
    await g.review.execute(g.admin, ref, { decision: "approve" });

    expect(await g.list.execute({})).toHaveLength(1);
    await g.commands.apply(bob, ref, { message: "I can help" });
    await expect(g.commands.cancel(bob, ref)).rejects.toThrow(/quest giver/);
    await g.commands.assign(ali, ref, { adventurer: bob.pubkey });
    await g.commands.submit(bob, ref, { note: "Fan balanced" });
    await g.commands.complete(ali, ref, { rating: 5, review: "Great" });
    expect((await g.detail.execute(ref))?.status).toBe("completed");
  });

  it("blocks sexual content and flags political content", async () => {
    const g = await setupGuild();
    const ali = await g.account("ali");
    await expect(g.commands.postQuest(ali, g.h.draft({ title: "Need porn editing help" }))).rejects.toThrow(/guild rules/);

    await g.commands.postQuest(ali, g.h.draft({ title: "Hand out flyers for my election campaign" }));
    await g.intake.idle();
    const [item] = await g.queue.execute("pending");
    expect(item?.moderation.flags).toEqual(["political"]);

    const ref = { pubkey: item!.quest.pubkey, dTag: item!.quest.dTag };
    await expect(g.review.execute(g.admin, ref, { decision: "reject" })).rejects.toThrow();
    await g.review.execute(g.admin, ref, { decision: "reject", reason: "No political campaigning" });
    expect((await g.queue.execute("rejected"))[0]?.moderation).toMatchObject({ reason: "No political campaigning", reviewedBy: "admin" });
  });

  it("auto mode approves clean quests immediately", async () => {
    const g = await setupGuild("auto");
    const ali = await g.account("ali");
    await g.commands.postQuest(ali, g.h.draft());
    await g.intake.idle();
    expect(await g.list.execute({})).toHaveLength(1);
  });
});
