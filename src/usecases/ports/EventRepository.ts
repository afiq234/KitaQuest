import type { NostrEvent, NostrFilter } from "@/models";

/** Outcome of storing an event. */
export type SaveResult =
  | { status: "saved" }
  /** an event with the same id is already stored */
  | { status: "duplicate" }
  /** a newer version of this replaceable/addressable event is already stored */
  | { status: "stale" };

/**
 * Event store. Implementations own NIP-01 storage semantics:
 * - replaceable kinds (0, 3, 10000–19999): latest per pubkey+kind wins
 * - addressable kinds (30000–39999): latest per kind+pubkey+d wins
 * Every version of a replaceable/addressable event is also kept in a version history
 * (used for "first seen" times and activity), but queries only return the current version.
 */
export interface EventRepository {
  save(event: NostrEvent): Promise<SaveResult>;
  /** Events matching any filter, newest first (ties: lowest id first). Each filter's `limit` is honoured. */
  query(filters: NostrFilter[]): Promise<NostrEvent[]>;
  getById(id: string): Promise<NostrEvent | undefined>;
  /** Current version of a replaceable/addressable event by its address ("kind:pubkey:d"; d is "" for replaceable). */
  getByAddress(address: string): Promise<NostrEvent | undefined>;
  /** All known versions of addressable/replaceable events of a kind, oldest first. */
  listVersions(kind: number): Promise<NostrEvent[]>;
  /** Deletes the given events if they were authored by `pubkey` (NIP-09). Returns the ids actually deleted. */
  deleteOwned(ids: string[], pubkey: string): Promise<string[]>;
  close(): Promise<void>;
}
