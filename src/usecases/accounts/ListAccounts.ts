import type { AccountDTO } from "@/models";
import type { Account, AccountRepository } from "../ports";
import { forbidden } from "../errors";
import { toAccountDTO } from "./shared";

/** GET /api/admin/accounts (admin only). */
export class ListAccounts {
  constructor(private readonly accounts: AccountRepository) {}

  async execute(viewer: Account): Promise<AccountDTO[]> {
    if (viewer.role !== "admin") throw forbidden();
    return (await this.accounts.list()).map(toAccountDTO).sort((a, b) => b.createdAt - a.createdAt);
  }
}
