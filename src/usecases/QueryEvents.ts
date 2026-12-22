import type { NostrEvent, NostrFilter } from "@/models";
import type { EventRepository } from "./ports";

export const MAX_QUERY_RESULTS = 500;

/** NIP-01 REQ: stored events matching the filters, newest first, capped. */
export class QueryEvents {
  constructor(private readonly repo: EventRepository) {}

  async execute(filters: NostrFilter[]): Promise<NostrEvent[]> {
    if (filters.length === 0) return [];
    const capped = filters.map((f) => ({ ...f, limit: Math.min(Math.max(0, f.limit ?? MAX_QUERY_RESULTS), MAX_QUERY_RESULTS) }));
    const events = await this.repo.query(capped);
    return events.slice(0, MAX_QUERY_RESULTS);
  }
}
