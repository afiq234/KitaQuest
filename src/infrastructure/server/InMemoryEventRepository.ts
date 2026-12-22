import { type NostrEvent, type NostrFilter, matchFilter } from "@/models";
import type { EventRepository, SaveResult } from "@/usecases/ports";
import { compareNewestFirst, mergeResults, storageAddress, supersedes } from "./eventOrdering";

/** EventRepository kept in process memory — for tests and ephemeral nodes. */
export class InMemoryEventRepository implements EventRepository {
  private readonly events = new Map<string, NostrEvent>();
  private readonly current = new Map<string, string>();
  /** every version of replaceable/addressable events, by id */
  private readonly versions = new Map<string, NostrEvent>();

  async save(event: NostrEvent): Promise<SaveResult> {
    if (this.events.has(event.id) || this.versions.has(event.id)) return { status: "duplicate" };
    const address = storageAddress(event);
    if (address) {
      const existing = this.events.get(this.current.get(address) ?? "");
      if (existing && !supersedes(event, existing)) return { status: "stale" };
      if (existing) this.events.delete(existing.id);
      this.current.set(address, event.id);
      this.versions.set(event.id, event);
    }
    this.events.set(event.id, event);
    return { status: "saved" };
  }

  async query(filters: NostrFilter[]): Promise<NostrEvent[]> {
    const all = [...this.events.values()].sort(compareNewestFirst);
    return mergeResults(
      filters.map((filter) => {
        const matches = all.filter((e) => matchFilter(filter, e));
        return filter.limit === undefined ? matches : matches.slice(0, Math.max(0, filter.limit));
      }),
    );
  }

  async getById(id: string): Promise<NostrEvent | undefined> {
    return this.events.get(id);
  }

  async getByAddress(address: string): Promise<NostrEvent | undefined> {
    const id = this.current.get(address);
    return id ? this.events.get(id) : undefined;
  }

  async listVersions(kind: number): Promise<NostrEvent[]> {
    return [...this.versions.values()].filter((e) => e.kind === kind).sort((a, b) => -compareNewestFirst(a, b));
  }

  async deleteOwned(ids: string[], pubkey: string): Promise<string[]> {
    const deleted: string[] = [];
    for (const id of ids) {
      const event = this.events.get(id);
      if (!event || event.pubkey !== pubkey) continue;
      this.events.delete(id);
      const address = storageAddress(event);
      if (address && this.current.get(address) === id) {
        this.current.delete(address);
        for (const v of this.versions.values()) if (storageAddress(v) === address) this.versions.delete(v.id);
      }
      deleted.push(id);
    }
    return deleted;
  }

  async close(): Promise<void> {}
}
