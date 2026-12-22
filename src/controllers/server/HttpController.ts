import express, { type ErrorRequestHandler, type Request, type Response, Router } from "express";
import { z } from "zod";
import type { ApiErrorDTO } from "@/models";
import {
  type AppErrorCode,
  AppError,
  type AuthenticateSession,
  type GetActivity,
  type GetAdventurer,
  type GetLeaderboard,
  type GetQuestDetail,
  type ListQuests,
  type ListTaverns,
  type Logger,
  type PublishEvent,
} from "@/usecases";
import { type AccountRoutesDeps, createAccountRoutes } from "./AccountRoutes";
import { currentAccount, resolveAccount } from "./auth";

export interface HttpControllerDeps {
  name: string;
  version: string;
  logger: Logger;
  publish: PublishEvent;
  listTaverns: ListTaverns;
  listQuests: ListQuests;
  getQuestDetail: GetQuestDetail;
  getAdventurer: GetAdventurer;
  getLeaderboard: GetLeaderboard;
  getActivity: GetActivity;
  /** web accounts, write commands and moderation */
  accounts: AccountRoutesDeps & { auth: AuthenticateSession };
}

const ERROR_STATUS: Record<AppErrorCode, number> = {
  invalid: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

const pubkey = z.string().regex(/^[0-9a-f]{64}$/, "expected a 64-char hex pubkey");
const limit = (max: number) => z.coerce.number().int().min(1).max(max).optional();

const questListSchema = z.object({
  tavern: z.string().max(40).optional(),
  sort: z.enum(["hot", "new", "top", "rewards"]).optional(),
  status: z.enum(["open", "active", "all"]).optional(),
  search: z.string().max(120).optional(),
  author: pubkey.optional(),
  assignee: pubkey.optional(),
  viewer: pubkey.optional(),
  limit: limit(200),
});
const questParamsSchema = z.object({ pubkey, dTag: z.string().min(1).max(200) });
const viewerSchema = z.object({ viewer: pubkey.optional() });
const pubkeyParamsSchema = z.object({ pubkey });
const limitSchema = (max: number) => z.object({ limit: limit(max) });

class BadRequest extends Error {}

/** Parses request input; throws BadRequest with a readable message. */
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new BadRequest(issue ? `${issue.path.join(".") || "input"}: ${issue.message}` : "bad request");
}

const fail = (res: Response, status: number, error: string) => res.status(status).json({ error } satisfies ApiErrorDTO);

/** JSON API under /api. Translates HTTP <-> use cases; no business rules here. */
export function createHttpController(deps: HttpControllerDeps): Router {
  const router = Router();
  router.use(express.json({ limit: "64kb" }));
  router.use(resolveAccount(deps.accounts.auth));

  /** The signed-in account's pubkey wins over ?viewer= (kept for Nostr-native clients). */
  const viewerOf = (res: Response, fallback?: string) => currentAccount(res)?.pubkey ?? fallback;

  router.get("/health", (_req, res) => {
    res.json({ ok: true, name: deps.name, version: deps.version });
  });

  router.get("/taverns", async (_req, res) => {
    res.json(await deps.listTaverns.execute());
  });

  router.get("/quests", async (req, res) => {
    const query = parse(questListSchema, req.query);
    res.json(await deps.listQuests.execute({ ...query, viewer: viewerOf(res, query.viewer) }, currentAccount(res)?.pubkey));
  });

  router.get("/quests/:pubkey/:dTag", async (req, res) => {
    const params = parse(questParamsSchema, req.params);
    const { viewer } = parse(viewerSchema, req.query);
    const detail = await deps.getQuestDetail.execute({
      ...params,
      viewer: viewerOf(res, viewer),
      requester: currentAccount(res)?.pubkey,
      admin: currentAccount(res)?.role === "admin",
    });
    if (!detail) return fail(res, 404, "quest not found");
    res.json(detail);
  });

  router.get("/adventurers/:pubkey", async (req, res) => {
    const { pubkey } = parse(pubkeyParamsSchema, req.params);
    res.json(await deps.getAdventurer.execute(pubkey));
  });

  router.get("/leaderboard", async (req, res) => {
    const { limit } = parse(limitSchema(100), req.query);
    res.json(await deps.getLeaderboard.execute(limit ?? 10));
  });

  router.get("/activity", async (req, res) => {
    const { limit } = parse(limitSchema(100), req.query);
    res.json(await deps.getActivity.execute(limit ?? 20));
  });

  router.post("/events", async (req: Request, res) => {
    const result = await deps.publish.execute(req.body);
    res.status(result.ok ? 200 : 400).json(result);
  });

  router.use(createAccountRoutes(deps.accounts));

  router.use((_req, res) => {
    fail(res, 404, "not found");
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof BadRequest) return fail(res, 400, err.message);
    if (err instanceof AppError) return fail(res, ERROR_STATUS[err.code], err.message);
    if (err instanceof z.ZodError) return fail(res, 400, err.issues[0]?.message ?? "bad request");
    // body-parser errors carry an HTTP status (invalid JSON → 400, too large → 413)
    const status = typeof err?.status === "number" && err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) deps.logger.error("http request failed", { error: String(err?.stack ?? err) });
    fail(res, status, status === 500 ? "internal server error" : String(err?.message ?? "bad request"));
  };
  router.use(onError);

  return router;
}
