import { KIND } from "@/models";
import type { EventBus, EventRepository } from "./ports";
import { GuildSnapshot } from "./GuildSnapshot";
import { QUEST_RELATED_KINDS } from "./questThread";

const SNAPSHOT_KINDS = [KIND.PROFILE, KIND.TAVERN, KIND.QUEST, ...QUEST_RELATED_KINDS];

/**
 * Provides the current GuildSnapshot to read use cases.
 * Rebuilt from the event store on demand and cached until the EventBus reports a new event.
 * (Swap this for persisted projections when data volumes grow — use cases only see `snapshot()`.)
 */
export class GuildReadModel {
  private cached: Promise<GuildSnapshot> | null = null;
  private readonly unsubscribe?: () => void;

  constructor(
    private readonly repo: EventRepository,
    bus?: EventBus,
  ) {
    // Without a bus we cannot know when data changes, so never cache.
    if (bus) this.unsubscribe = bus.subscribe(() => this.invalidate());
  }

  private get caching(): boolean {
    return this.unsubscribe !== undefined;
  }

  invalidate(): void {
    this.cached = null;
  }

  snapshot(): Promise<GuildSnapshot> {
    if (this.caching && this.cached) return this.cached;
    const pending = this.build();
    if (this.caching) {
      this.cached = pending;
      pending.catch(() => {
        if (this.cached === pending) this.cached = null;
      });
    }
    return pending;
  }

  private async build(): Promise<GuildSnapshot> {
    const [events, questVersions] = await Promise.all([
      this.repo.query([{ kinds: SNAPSHOT_KINDS }]),
      this.repo.listVersions(KIND.QUEST),
    ]);
    return new GuildSnapshot({ events, questVersions });
  }

  dispose(): void {
    this.unsubscribe?.();
  }
}
