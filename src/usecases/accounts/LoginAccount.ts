import { z } from "zod";
import type { AuthResultDTO } from "@/models";
import type { AccountRepository } from "../ports";
import { unauthorized } from "../errors";
import { type SessionIssuerDeps, issueSession } from "./shared";

const loginSchema = z.object({ username: z.string().trim().toLowerCase().max(100), password: z.string().max(200) });

/** POST /api/auth/login */
export class LoginAccount {
  constructor(private readonly deps: SessionIssuerDeps & { accounts: AccountRepository }) {}

  async execute(input: unknown): Promise<AuthResultDTO> {
    const parsed = loginSchema.safeParse(input);
    const fail = unauthorized("Wrong username or password");
    if (!parsed.success) throw fail;
    const account = await this.deps.accounts.findByUsername(parsed.data.username);
    if (!account || !(await this.deps.secrets.verifyPassword(parsed.data.password, account.passwordHash))) throw fail;
    return issueSession(this.deps, account);
  }
}
