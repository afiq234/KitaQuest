import { z } from "zod";
import type { AccountDTO, AuthResultDTO } from "@/models";
import type { Account, Clock, Secrets, SessionRepository } from "../ports";

export const DEFAULT_SESSION_TTL_SECONDS = 30 * 24 * 3600;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "Username must be 3–24 characters: letters, numbers or _");
export const passwordSchema = z.string().min(8, "Password needs at least 8 characters").max(200);
export const displayNameSchema = z.string().trim().min(2, "Name needs at least 2 characters").max(40);

export function toAccountDTO(account: Account): AccountDTO {
  return {
    id: account.id,
    username: account.username,
    displayName: account.displayName,
    role: account.role,
    pubkey: account.pubkey,
    createdAt: account.createdAt,
  };
}

export interface SessionIssuerDeps {
  sessions: SessionRepository;
  secrets: Secrets;
  clock: Clock;
  sessionTtlSeconds?: number;
}

export async function issueSession(deps: SessionIssuerDeps, account: Account): Promise<AuthResultDTO> {
  const token = deps.secrets.randomToken();
  const expiresAt = deps.clock.now() + (deps.sessionTtlSeconds ?? DEFAULT_SESSION_TTL_SECONDS);
  await deps.sessions.create({ token, accountId: account.id, expiresAt });
  return { token, expiresAt, account: toAccountDTO(account) };
}
