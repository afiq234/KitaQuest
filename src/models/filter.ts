import type { NostrEvent, NostrFilter } from "./nostr";

/** NIP-01 filter matching (used by the relay for live subscriptions). */
export function matchFilter(filter: NostrFilter, event: NostrEvent): boolean {
  if (filter.ids && !filter.ids.includes(event.id)) return false;
  if (filter.kinds && !filter.kinds.includes(event.kind)) return false;
  if (filter.authors && !filter.authors.includes(event.pubkey)) return false;
  if (filter.since !== undefined && event.created_at < filter.since) return false;
  if (filter.until !== undefined && event.created_at > filter.until) return false;
  for (const key of Object.keys(filter)) {
    if (!key.startsWith("#") || key.length !== 2) continue;
    const values = filter[key as `#${string}`];
    if (!values) continue;
    const name = key.slice(1);
    if (!event.tags.some((t) => t[0] === name && values.includes(t[1]))) return false;
  }
  return true;
}

export function matchFilters(filters: NostrFilter[], event: NostrEvent): boolean {
  return filters.some((f) => matchFilter(f, event));
}
