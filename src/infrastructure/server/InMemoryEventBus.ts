import type { NostrEvent } from "@/models";
import type { EventBus, EventHandler, Logger } from "@/usecases/ports";

/** Synchronous in-process fan-out. A failing subscriber never affects the others. */
export class InMemoryEventBus implements EventBus {
  private readonly handlers = new Set<EventHandler>();

  constructor(private readonly logger?: Logger) {}

  publish(event: NostrEvent): void {
    for (const handler of [...this.handlers]) {
      try {
        handler(event);
      } catch (err) {
        this.logger?.error("event bus subscriber failed", { error: String(err) });
      }
    }
  }

  subscribe(handler: EventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }
}
