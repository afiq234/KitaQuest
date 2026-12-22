/**
 * COMPOSITION ROOT — wires infrastructure → use cases → controllers and starts the guild node.
 */
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { randomBytes } from "node:crypto";
import {
  AuthenticateSession,
  EnsureAdminAccount,
  GetActivity,
  GetAdventurer,
  GetLeaderboard,
  GetQuestDetail,
  GuildReadModel,
  ListAccounts,
  ListModerationQueue,
  ListQuests,
  ListTaverns,
  LoginAccount,
  ModerationIntake,
  ModerationPolicy,
  PublishEvent,
  QueryEvents,
  QuestCommands,
  RegisterAccount,
  ReviewQuest,
  SeedNetwork,
} from "@/usecases";
import { loadConfig } from "@/infrastructure/server/config";
import { ConsoleLogger } from "@/infrastructure/server/ConsoleLogger";
import { SqliteEventRepository } from "@/infrastructure/server/SqliteEventRepository";
import { InMemoryEventBus } from "@/infrastructure/server/InMemoryEventBus";
import { NostrToolsCrypto } from "@/infrastructure/server/NostrToolsCrypto";
import { SystemClock } from "@/infrastructure/server/SystemClock";
import { TokenBucketRateLimiter } from "@/infrastructure/server/TokenBucketRateLimiter";
import { deriveNpcKeys, loadOrCreateNodeKey } from "@/infrastructure/server/KeyStore";
import { GUILD_SCENARIO } from "@/infrastructure/server/demoScenario";
import { SqliteAppStore } from "@/infrastructure/server/SqliteAppStore";
import { NodeSecrets } from "@/infrastructure/server/NodeSecrets";
import { KeywordContentScreener } from "@/infrastructure/server/KeywordContentScreener";
import { createHttpController } from "@/controllers/server/HttpController";
import { RelayController } from "@/controllers/server/RelayController";

const NAME = "KitaQuest Guild Node";
const VERSION = "0.1.0";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = new ConsoleLogger(config.logLevel);

  /* ---------- infrastructure ---------- */
  const repo = SqliteEventRepository.inDataDir(config.dataDir);
  const bus = new InMemoryEventBus(logger);
  const crypto = new NostrToolsCrypto();
  const clock = new SystemClock();
  const nodeKey = loadOrCreateNodeKey(config.dataDir);
  const nodePubkey = crypto.publicKey(nodeKey);
  const npcKeys = deriveNpcKeys(nodeKey, GUILD_SCENARIO.npcs.length);
  const appStore = SqliteAppStore.inDataDir(config.dataDir);
  const secrets = new NodeSecrets();
  const screener = new KeywordContentScreener();

  /* ---------- use cases ---------- */
  const publish = new PublishEvent({
    repo,
    bus,
    verifier: crypto,
    clock,
    logger,
    limits: {
      events: new TokenBucketRateLimiter(30, 60, clock),
      quests: new TokenBucketRateLimiter(10, 3600, clock),
    },
  });
  const readModel = new GuildReadModel(repo, bus);

  // quests by the node and its demo NPCs skip the moderation queue
  const moderation = new ModerationPolicy(appStore.moderation, new Set([nodePubkey, ...npcKeys.map((k) => crypto.publicKey(k))]));
  const intake = new ModerationIntake({
    bus,
    repo: appStore.moderation,
    policy: moderation,
    screener,
    clock,
    logger,
    mode: config.moderationMode,
  });

  const seed = await new SeedNetwork({ repo, publish, signer: crypto, clock, logger }).execute(
    GUILD_SCENARIO,
    { node: nodeKey, npcs: npcKeys },
    { demo: config.seedDemo },
  );
  if (seed.rejected > 0) logger.warn("some seed events were rejected", { rejected: seed.rejected });

  const sessionDeps = { sessions: appStore.sessions, secrets, clock, sessionTtlSeconds: config.sessionTtlSeconds };
  const register = new RegisterAccount({ ...sessionDeps, accounts: appStore.accounts, signer: crypto, publish, logger });
  const adminPassword = config.admin.password ?? randomBytes(9).toString("base64url");
  const admin = await new EnsureAdminAccount(appStore.accounts, register, logger).execute({
    username: config.admin.username,
    password: adminPassword,
  });
  if (admin === "created") {
    logger.warn("temporary admin account created — change this before going public", {
      username: config.admin.username,
      ...(config.admin.password ? {} : { password: adminPassword }),
    });
  }

  /* ---------- controllers ---------- */
  const relay = new RelayController({
    publish,
    query: new QueryEvents(repo),
    bus,
    logger,
    info: {
      name: NAME,
      description: "A KitaQuest adventurer guild: real-life quests, XP and reputation over Nostr.",
      pubkey: nodePubkey,
      software: "kitaquest",
      version: VERSION,
    },
  });

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.get("/", relay.nip11());
  if (config.corsOrigins.length > 0) {
    const allowed = new Set(config.corsOrigins);
    app.use("/api", (req, res, next) => {
      const origin = req.header("origin");
      if (origin && (allowed.has("*") || allowed.has(origin))) {
        res.setHeader("Access-Control-Allow-Origin", allowed.has("*") ? "*" : origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      }
      if (req.method === "OPTIONS") return void res.status(204).end();
      next();
    });
  }
  app.use(
    "/api",
    createHttpController({
      name: NAME,
      version: VERSION,
      logger,
      publish,
      listTaverns: new ListTaverns(readModel, clock, moderation),
      listQuests: new ListQuests(readModel, clock, moderation),
      getQuestDetail: new GetQuestDetail(readModel, clock, moderation),
      getAdventurer: new GetAdventurer(readModel),
      getLeaderboard: new GetLeaderboard(readModel),
      getActivity: new GetActivity(readModel, moderation),
      accounts: {
        auth: new AuthenticateSession(appStore.sessions, appStore.accounts, clock),
        register,
        login: new LoginAccount({ ...sessionDeps, accounts: appStore.accounts }),
        commands: new QuestCommands({ publish, signer: crypto, readModel, moderation, screener, clock }),
        listModerationQueue: new ListModerationQueue(readModel, moderation, clock),
        reviewQuest: new ReviewQuest(readModel, appStore.moderation, clock),
        listAccounts: new ListAccounts(appStore.accounts),
      },
    }),
  );

  if (config.production) {
    const indexHtml = path.join(config.clientDir, "index.html");
    if (!existsSync(indexHtml)) logger.warn("client build not found — run `npm run build`", { clientDir: config.clientDir });
    app.use(express.static(config.clientDir, { index: false, maxAge: "1h" }));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path.startsWith("/relay")) return next();
      res.sendFile(indexHtml, (err) => err && next());
    });
  }

  const server = createServer(app);
  relay.attach(server, { path: "/relay", exclusive: config.production });

  await new Promise<void>((resolve) => server.listen(config.port, config.host, resolve));
  const shownHost = config.host === "0.0.0.0" || config.host === "::" ? "localhost" : config.host;
  logger.info(`${NAME} v${VERSION} ready`, { dataDir: config.dataDir, demo: config.seedDemo, pubkey: nodePubkey });
  logger.info(`  API:   http://${shownHost}:${config.port}/api`);
  logger.info(`  Relay: ws://${shownHost}:${config.port}/relay`);
  if (config.production) logger.info(`  App:   http://${shownHost}:${config.port}/`);

  /* ---------- graceful shutdown ---------- */
  let stopping = false;
  const shutdown = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info(`received ${signal}, shutting down`);
    const force = setTimeout(() => process.exit(1), 5000);
    force.unref();
    try {
      await relay.close();
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
      intake.dispose();
      readModel.dispose();
      await repo.close();
      appStore.close();
      process.exit(0);
    } catch (err) {
      logger.error("shutdown failed", { error: String(err) });
      process.exit(1);
    }
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("fatal: failed to start KitaQuest server", err);
  process.exit(1);
});
