import type { NextFunction, Request, RequestHandler, Response } from "express";
import { type Account, type AuthenticateSession, forbidden, unauthorized } from "@/usecases";

/** Bearer token from the Authorization header. */
export function bearerToken(req: Request): string | undefined {
  const header = req.header("authorization");
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1];
}

/** Resolves the (optional) signed-in account into res.locals.account. */
export function resolveAccount(auth: AuthenticateSession): RequestHandler {
  return async (req, res, next) => {
    try {
      res.locals.account = await auth.execute(bearerToken(req));
      next();
    } catch (err) {
      next(err);
    }
  };
}

export const currentAccount = (res: Response): Account | undefined => res.locals.account as Account | undefined;

export function requireAccount(res: Response): Account {
  const account = currentAccount(res);
  if (!account) throw unauthorized();
  return account;
}

export function requireAdmin(res: Response): Account {
  const account = requireAccount(res);
  if (account.role !== "admin") throw forbidden("Admins only");
  return account;
}

/** Wraps an async handler so thrown errors reach the error middleware (Express 5 also does this, kept explicit). */
export const handle =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);
