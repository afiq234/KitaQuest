import type { NostrEvent } from "@/models";

export type EventHandler = (event: NostrEvent) => void;

/** Fan-out of newly accepted events (relay live subscriptions, read-model invalidation…). */
export interface EventBus {
  publish(event: NostrEvent): void;
  /** Returns an unsubscribe function. */
  subscribe(handler: EventHandler): () => void;
}
