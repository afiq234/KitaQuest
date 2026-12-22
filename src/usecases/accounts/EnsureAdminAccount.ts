import type { AccountRepository, Logger } from "../ports";
import type { RegisterAccount } from "./RegisterAccount";

/**
 * Startup step: makes sure the temporary admin account exists.
 * (Replace with proper role management once there is more than one moderator.)
 */
export class EnsureAdminAccount {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly register: RegisterAccount,
    private readonly logger: Logger,
  ) {}

  async execute(credentials: { username: string; password: string }): Promise<"created" | "exists"> {
    const existing = await this.accounts.findByUsername(credentials.username);
    if (existing) {
      if (existing.role !== "admin") this.logger.warn("admin username belongs to a non-admin account", { username: existing.username });
      return "exists";
    }
    await this.register.create({ username: credentials.username, password: credentials.password, displayName: "Guild Admin" }, "admin");
    return "created";
  }
}
