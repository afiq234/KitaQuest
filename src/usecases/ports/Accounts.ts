/** Who an account is allowed to be. `admin` is the temporary moderator role. */
export type AccountRole = "user" | "admin";

/**
 * A registered web account. The node keeps the account's Nostr key (custodial) and signs
 * events for it, so the web client never handles keys.
 */
export interface Account {
  id: string;
  username: string;
  displayName: string;
  role: AccountRole;
  pubkey: string;
  /** hex secret key — custodial; encrypt at rest before going to production */
  secretKeyHex: string;
  passwordHash: string;
  createdAt: number;
}

export interface AccountRepository {
  create(account: Account): Promise<void>;
  findById(id: string): Promise<Account | undefined>;
  findByUsername(username: string): Promise<Account | undefined>;
  findByPubkey(pubkey: string): Promise<Account | undefined>;
  list(): Promise<Account[]>;
}

export interface Session {
  token: string;
  accountId: string;
  expiresAt: number;
}

export interface SessionRepository {
  create(session: Session): Promise<void>;
  find(token: string): Promise<Session | undefined>;
  delete(token: string): Promise<void>;
}

/** Password hashing + randomness used by account use cases. */
export interface Secrets {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  /** Opaque URL-safe token for sessions. */
  randomToken(): string;
  /** Random id for new records. */
  randomId(): string;
  /** New 32-byte Nostr secret key. */
  generateSecretKey(): Uint8Array;
}
