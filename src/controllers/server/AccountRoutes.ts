import { Router } from "express";
import { z } from "zod";
import type {
  AuthenticateSession,
  ListAccounts,
  ListModerationQueue,
  LoginAccount,
  QuestCommands,
  RegisterAccount,
  ReviewQuest,
} from "@/usecases";
import { bearerToken, handle, requireAccount, requireAdmin } from "./auth";

export interface AccountRoutesDeps {
  auth: AuthenticateSession;
  register: RegisterAccount;
  login: LoginAccount;
  commands: QuestCommands;
  listModerationQueue: ListModerationQueue;
  reviewQuest: ReviewQuest;
  listAccounts: ListAccounts;
}

const questRef = z.object({ pubkey: z.string().regex(/^[0-9a-f]{64}$/), dTag: z.string().min(1).max(200) });
const moderationStatus = z.object({ status: z.enum(["pending", "approved", "rejected"]).default("pending") });

/**
 * Web-account endpoints:
 *   /auth/*                 register, login, logout, me
 *   /quests (POST) + /quests/:pubkey/:dTag/<action>   write commands (signed in)
 *   /admin/*                moderation + accounts (admin)
 */
export function createAccountRoutes(deps: AccountRoutesDeps): Router {
  const router = Router();

  /* ---------- auth ---------- */
  router.post("/auth/register", handle(async (req, res) => res.status(201).json(await deps.register.execute(req.body))));
  router.post("/auth/login", handle(async (req, res) => res.json(await deps.login.execute(req.body))));
  router.post(
    "/auth/logout",
    handle(async (req, res) => {
      const token = bearerToken(req);
      if (token) await deps.auth.logout(token);
      res.status(204).end();
    }),
  );
  router.get(
    "/auth/me",
    handle(async (_req, res) => {
      const a = requireAccount(res);
      res.json({ id: a.id, username: a.username, displayName: a.displayName, role: a.role, pubkey: a.pubkey, createdAt: a.createdAt });
    }),
  );

  /* ---------- quest commands ---------- */
  router.post("/quests", handle(async (req, res) => res.status(201).json(await deps.commands.postQuest(requireAccount(res), req.body))));

  const action = (name: string, run: (ref: z.infer<typeof questRef>, body: unknown, res: Parameters<typeof requireAccount>[0]) => Promise<unknown>) =>
    router.post(
      `/quests/:pubkey/:dTag/${name}`,
      handle(async (req, res) => {
        const ref = questRef.parse(req.params);
        res.json(await run(ref, req.body, res));
      }),
    );
  action("apply", (ref, body, res) => deps.commands.apply(requireAccount(res), ref, body));
  action("assign", (ref, body, res) => deps.commands.assign(requireAccount(res), ref, body));
  action("submit", (ref, body, res) => deps.commands.submit(requireAccount(res), ref, body));
  action("complete", (ref, body, res) => deps.commands.complete(requireAccount(res), ref, body));
  action("cancel", (ref, _body, res) => deps.commands.cancel(requireAccount(res), ref));
  action("comments", (ref, body, res) => deps.commands.comment(requireAccount(res), ref, body));
  action("vote", (ref, body, res) => deps.commands.vote(requireAccount(res), ref, body));

  /* ---------- admin ---------- */
  router.get(
    "/admin/moderation",
    handle(async (req, res) => {
      requireAdmin(res);
      const { status } = moderationStatus.parse(req.query);
      res.json(await deps.listModerationQueue.execute(status));
    }),
  );
  router.get(
    "/admin/moderation/counts",
    handle(async (_req, res) => {
      requireAdmin(res);
      res.json(await deps.listModerationQueue.counts());
    }),
  );
  router.post(
    "/admin/moderation/:pubkey/:dTag",
    handle(async (req, res) => res.json(await deps.reviewQuest.execute(requireAdmin(res), questRef.parse(req.params), req.body))),
  );
  router.get("/admin/accounts", handle(async (_req, res) => res.json(await deps.listAccounts.execute(requireAdmin(res)))));

  return router;
}
