export type Role = "user" | "admin";

/** A signed-in web account. `personId` links it to its public adventurer profile. */
export interface Account {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  personId: string;
  createdAt: Date;
}

export interface Session {
  token: string;
  expiresAt: Date;
  account: Account;
}

export const isAdmin = (account: Account | null | undefined): boolean => account?.role === "admin";
