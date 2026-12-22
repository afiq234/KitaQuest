import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  Account,
  AccountRepository,
  ModerationRecord,
  ModerationRepository,
  Session,
  SessionRepository,
} from "@/usecases/ports";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL,
  pubkey        TEXT NOT NULL UNIQUE,
  secret_key    TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS moderation (
  address     TEXT PRIMARY KEY,
  pubkey      TEXT NOT NULL,
  status      TEXT NOT NULL,
  flags       TEXT NOT NULL,
  reason      TEXT,
  reviewed_by TEXT,
  reviewed_at INTEGER,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS moderation_status ON moderation(status);
`;

/**
 * Application data that is not Nostr events: accounts, sessions and moderation decisions.
 * Kept in its own SQLite file so the event store stays a pure relay database.
 */
export class SqliteAppStore {
  readonly accounts: AccountRepository;
  readonly sessions: SessionRepository;
  readonly moderation: ModerationRepository;

  constructor(private readonly db: DatabaseSync) {
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    db.exec(SCHEMA);
    this.accounts = new SqliteAccountRepository(db);
    this.sessions = new SqliteSessionRepository(db);
    this.moderation = new SqliteModerationRepository(db);
  }

  static inDataDir(dataDir: string): SqliteAppStore {
    mkdirSync(dataDir, { recursive: true });
    return new SqliteAppStore(new DatabaseSync(path.join(dataDir, "app.db")));
  }

  static inMemory(): SqliteAppStore {
    return new SqliteAppStore(new DatabaseSync(":memory:"));
  }

  close(): void {
    this.db.close();
  }
}

interface AccountRow {
  id: string;
  username: string;
  display_name: string;
  role: string;
  pubkey: string;
  secret_key: string;
  password_hash: string;
  created_at: number;
}

const toAccount = (row: AccountRow): Account => ({
  id: row.id,
  username: row.username,
  displayName: row.display_name,
  role: row.role === "admin" ? "admin" : "user",
  pubkey: row.pubkey,
  secretKeyHex: row.secret_key,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
});

class SqliteAccountRepository implements AccountRepository {
  constructor(private readonly db: DatabaseSync) {}

  private one(where: string, value: string): Account | undefined {
    const row = this.db.prepare(`SELECT * FROM accounts WHERE ${where} = ?`).get(value) as AccountRow | undefined;
    return row ? toAccount(row) : undefined;
  }

  async create(a: Account): Promise<void> {
    this.db
      .prepare(
        "INSERT INTO accounts (id, username, display_name, role, pubkey, secret_key, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(a.id, a.username, a.displayName, a.role, a.pubkey, a.secretKeyHex, a.passwordHash, a.createdAt);
  }

  async findById(id: string) {
    return this.one("id", id);
  }

  async findByUsername(username: string) {
    return this.one("username", username);
  }

  async findByPubkey(pubkey: string) {
    return this.one("pubkey", pubkey);
  }

  async list(): Promise<Account[]> {
    return (this.db.prepare("SELECT * FROM accounts ORDER BY created_at DESC").all() as unknown as AccountRow[]).map(toAccount);
  }
}

class SqliteSessionRepository implements SessionRepository {
  constructor(private readonly db: DatabaseSync) {}

  async create(s: Session): Promise<void> {
    this.db.prepare("INSERT INTO sessions (token, account_id, expires_at) VALUES (?, ?, ?)").run(s.token, s.accountId, s.expiresAt);
  }

  async find(token: string): Promise<Session | undefined> {
    const row = this.db.prepare("SELECT token, account_id, expires_at FROM sessions WHERE token = ?").get(token) as
      | { token: string; account_id: string; expires_at: number }
      | undefined;
    return row ? { token: row.token, accountId: row.account_id, expiresAt: row.expires_at } : undefined;
  }

  async delete(token: string): Promise<void> {
    this.db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  }
}

interface ModerationRow {
  address: string;
  pubkey: string;
  status: string;
  flags: string;
  reason: string | null;
  reviewed_by: string | null;
  reviewed_at: number | null;
  created_at: number;
}

const toRecord = (row: ModerationRow): ModerationRecord => {
  const record: ModerationRecord = {
    address: row.address,
    pubkey: row.pubkey,
    status: row.status === "approved" || row.status === "rejected" ? row.status : "pending",
    flags: JSON.parse(row.flags) as string[],
    createdAt: row.created_at,
  };
  if (row.reason) record.reason = row.reason;
  if (row.reviewed_by) record.reviewedBy = row.reviewed_by;
  if (row.reviewed_at !== null) record.reviewedAt = row.reviewed_at;
  return record;
};

class SqliteModerationRepository implements ModerationRepository {
  constructor(private readonly db: DatabaseSync) {}

  async get(address: string): Promise<ModerationRecord | undefined> {
    const row = this.db.prepare("SELECT * FROM moderation WHERE address = ?").get(address) as ModerationRow | undefined;
    return row ? toRecord(row) : undefined;
  }

  async save(r: ModerationRecord): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO moderation (address, pubkey, status, flags, reason, reviewed_by, reviewed_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(address) DO UPDATE SET status = excluded.status, flags = excluded.flags, reason = excluded.reason,
           reviewed_by = excluded.reviewed_by, reviewed_at = excluded.reviewed_at`,
      )
      .run(r.address, r.pubkey, r.status, JSON.stringify(r.flags), r.reason ?? null, r.reviewedBy ?? null, r.reviewedAt ?? null, r.createdAt);
  }

  async all(): Promise<ModerationRecord[]> {
    return (this.db.prepare("SELECT * FROM moderation").all() as unknown as ModerationRow[]).map(toRecord);
  }
}
