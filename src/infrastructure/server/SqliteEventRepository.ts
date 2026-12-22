import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { type NostrEvent, type NostrFilter, getTagValue } from "@/models";
import type { EventRepository, SaveResult } from "@/usecases/ports";
import { mergeResults, storageAddress, supersedes } from "./eventOrdering";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS events (
  id          TEXT PRIMARY KEY,
  pubkey      TEXT NOT NULL,
  kind        INTEGER NOT NULL,
  created_at  INTEGER NOT NULL,
  content     TEXT NOT NULL,
  tags        TEXT NOT NULL,
  sig         TEXT NOT NULL,
  d           TEXT,
  address     TEXT,
  first_seen  INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS events_address ON events(address) WHERE address IS NOT NULL;
CREATE INDEX IF NOT EXISTS events_kind_time ON events(kind, created_at DESC);
CREATE INDEX IF NOT EXISTS events_pubkey_kind ON events(pubkey, kind);
CREATE INDEX IF NOT EXISTS events_time ON events(created_at DESC);

CREATE TABLE IF NOT EXISTS event_tags (
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  value    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS event_tags_lookup ON event_tags(name, value);
CREATE INDEX IF NOT EXISTS event_tags_event ON event_tags(event_id);

-- history of replaceable/addressable events (current version included)
CREATE TABLE IF NOT EXISTS event_versions (
  id         TEXT PRIMARY KEY,
  address    TEXT NOT NULL,
  kind       INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  json       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS event_versions_kind ON event_versions(kind, created_at);
CREATE INDEX IF NOT EXISTS event_versions_address ON event_versions(address);
`;

interface EventRow {
  id: string;
  pubkey: string;
  kind: number;
  created_at: number;
  content: string;
  tags: string;
  sig: string;
}

const COLUMNS = "e.id, e.pubkey, e.kind, e.created_at, e.content, e.tags, e.sig";

const toEvent = (row: EventRow): NostrEvent => ({
  id: row.id,
  pubkey: row.pubkey,
  kind: Number(row.kind),
  created_at: Number(row.created_at),
  content: row.content,
  tags: JSON.parse(row.tags) as string[][],
  sig: row.sig,
});

/** EventRepository on the built-in node:sqlite driver (WAL mode). Pass ":memory:" for an ephemeral database. */
export class SqliteEventRepository implements EventRepository {
  private readonly db: DatabaseSync;

  constructor(file: string) {
    if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;");
    this.db.exec(SCHEMA);
  }

  static inDataDir(dataDir: string): SqliteEventRepository {
    return new SqliteEventRepository(path.join(dataDir, "kitaquest.db"));
  }

  private transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const out = fn();
      this.db.exec("COMMIT");
      return out;
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  async save(event: NostrEvent): Promise<SaveResult> {
    return this.transaction((): SaveResult => {
      const known =
        this.db.prepare("SELECT 1 FROM events WHERE id = ?").get(event.id) ??
        this.db.prepare("SELECT 1 FROM event_versions WHERE id = ?").get(event.id);
      if (known) return { status: "duplicate" };

      const address = storageAddress(event) ?? null;
      let firstSeen = event.created_at;
      if (address) {
        const row = this.db
          .prepare(`SELECT ${COLUMNS}, e.first_seen FROM events e WHERE e.address = ?`)
          .get(address) as (EventRow & { first_seen: number }) | undefined;
        if (row) {
          if (!supersedes(event, toEvent(row))) return { status: "stale" };
          firstSeen = Math.min(Number(row.first_seen), event.created_at);
          this.db.prepare("DELETE FROM events WHERE id = ?").run(row.id);
        }
        this.db
          .prepare("INSERT INTO event_versions (id, address, kind, created_at, json) VALUES (?, ?, ?, ?, ?)")
          .run(event.id, address, event.kind, event.created_at, JSON.stringify(event));
      }

      this.db
        .prepare(
          `INSERT INTO events (id, pubkey, kind, created_at, content, tags, sig, d, address, first_seen)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          event.id,
          event.pubkey,
          event.kind,
          event.created_at,
          event.content,
          JSON.stringify(event.tags),
          event.sig,
          getTagValue(event, "d") ?? null,
          address,
          firstSeen,
        );
      const insertTag = this.db.prepare("INSERT INTO event_tags (event_id, name, value) VALUES (?, ?, ?)");
      for (const tag of event.tags) {
        const [name, value] = tag;
        if (name?.length === 1 && typeof value === "string") insertTag.run(event.id, name, value);
      }
      return { status: "saved" };
    });
  }

  async query(filters: NostrFilter[]): Promise<NostrEvent[]> {
    return mergeResults(filters.map((f) => this.queryOne(f)));
  }

  private queryOne(filter: NostrFilter): NostrEvent[] {
    const where: string[] = [];
    const params: SQLInputValue[] = [];
    const inList = (column: string, values: readonly (string | number)[]) => {
      where.push(`${column} IN (${values.map(() => "?").join(",")})`);
      params.push(...values);
    };

    if (filter.limit !== undefined && filter.limit <= 0) return [];
    for (const key of ["ids", "authors", "kinds"] as const) if (filter[key]?.length === 0) return [];
    if (filter.ids) inList("e.id", filter.ids);
    if (filter.authors) inList("e.pubkey", filter.authors);
    if (filter.kinds) inList("e.kind", filter.kinds);
    if (filter.since !== undefined) {
      where.push("e.created_at >= ?");
      params.push(filter.since);
    }
    if (filter.until !== undefined) {
      where.push("e.created_at <= ?");
      params.push(filter.until);
    }
    for (const [key, values] of Object.entries(filter)) {
      if (!key.startsWith("#") || key.length !== 2 || !Array.isArray(values)) continue;
      if (values.length === 0) return [];
      where.push(
        `EXISTS (SELECT 1 FROM event_tags t WHERE t.event_id = e.id AND t.name = ? AND t.value IN (${values.map(() => "?").join(",")}))`,
      );
      params.push(key.slice(1), ...(values as string[]));
    }

    let sql = `SELECT ${COLUMNS} FROM events e`;
    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += " ORDER BY e.created_at DESC, e.id ASC";
    if (filter.limit !== undefined) {
      sql += " LIMIT ?";
      params.push(Math.floor(filter.limit));
    }
    return (this.db.prepare(sql).all(...params) as unknown as EventRow[]).map(toEvent);
  }

  async getById(id: string): Promise<NostrEvent | undefined> {
    const row = this.db.prepare(`SELECT ${COLUMNS} FROM events e WHERE e.id = ?`).get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  async getByAddress(address: string): Promise<NostrEvent | undefined> {
    const row = this.db.prepare(`SELECT ${COLUMNS} FROM events e WHERE e.address = ?`).get(address) as EventRow | undefined;
    return row && toEvent(row);
  }

  async listVersions(kind: number): Promise<NostrEvent[]> {
    const rows = this.db
      .prepare("SELECT json FROM event_versions WHERE kind = ? ORDER BY created_at ASC, id ASC")
      .all(kind) as { json: string }[];
    return rows.map((r) => JSON.parse(r.json) as NostrEvent);
  }

  async deleteOwned(ids: string[], pubkey: string): Promise<string[]> {
    if (ids.length === 0) return [];
    return this.transaction(() => {
      const deleted: string[] = [];
      for (const id of ids) {
        const row = this.db.prepare("SELECT address FROM events WHERE id = ? AND pubkey = ?").get(id, pubkey) as
          | { address: string | null }
          | undefined;
        if (!row) continue;
        this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
        if (row.address) this.db.prepare("DELETE FROM event_versions WHERE address = ?").run(row.address);
        deleted.push(id);
      }
      return deleted;
    });
  }

  async close(): Promise<void> {
    if (this.db.isOpen) this.db.close();
  }
}
