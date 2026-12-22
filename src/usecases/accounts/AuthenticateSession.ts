import type { Account, AccountRepository, Clock, SessionRepository } from "../ports";

/** Resolves a bearer token to its account (undefined when missing, unknown or expired). */
export class AuthenticateSession {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly accounts: AccountRepository,
    private readonly clock: Clock,
  ) {}

  async execute(token: string | undefined): Promise<Account | undefined> {
    if (!token) return undefined;
    const session = await this.sessions.find(token);
    if (!session) return undefined;
    if (session.expiresAt <= this.clock.now()) {
      await this.sessions.delete(token);
      return undefined;
    }
    return this.accounts.findById(session.accountId);
  }

  logout(token: string): Promise<void> {
    return this.sessions.delete(token);
  }
}
