import { type NostrEvent, addressOf, isReplaceableKind } from "@/models";

/**
 * Storage key for replaceable ("kind:pubkey:") and addressable ("kind:pubkey:d") events;
 * undefined for regular events. Shared by every EventRepository implementation.
 */
export function storageAddress(event: Pick<NostrEvent, "kind" | "pubkey" | "tags">): string | undefined {
  if (isReplaceableKind(event.kind)) return `${event.kind}:${event.pubkey}:`;
  return addressOf(event);
}

/** NIP-01 ordering for replacement: later created_at wins; on ties the lowest id wins. */
export function supersedes(candidate: NostrEvent, existing: NostrEvent): boolean {
  return candidate.created_at > existing.created_at || (candidate.created_at === existing.created_at && candidate.id < existing.id);
}

/** Query result order: newest first, ties by id. */
export function compareNewestFirst(a: NostrEvent, b: NostrEvent): number {
  return b.created_at - a.created_at || a.id.localeCompare(b.id);
}

/** Merges per-filter results: de-duplicates and sorts newest first. */
export function mergeResults(lists: NostrEvent[][]): NostrEvent[] {
  const byId = new Map<string, NostrEvent>();
  for (const list of lists) for (const e of list) byId.set(e.id, e);
  return [...byId.values()].sort(compareNewestFirst);
}
