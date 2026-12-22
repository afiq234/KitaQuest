import { generateSecretKey } from "nostr-tools/pure";
import {
  type EventTemplate,
  type NostrEvent,
  type PublishResultDTO,
  type Quest,
  type QuestDraft,
  KIND,
  buildQuestEvent,
  buildTavernEvent,
  makeAddress,
  parseQuest,
} from "@/models";
import { InMemoryEventRepository } from "@/infrastructure/server/InMemoryEventRepository";
import { InMemoryEventBus } from "@/infrastructure/server/InMemoryEventBus";
import { NostrToolsCrypto } from "@/infrastructure/server/NostrToolsCrypto";
import { FixedClock } from "@/infrastructure/server/SystemClock";
import { SilentLogger } from "@/infrastructure/server/ConsoleLogger";
import { UnlimitedRateLimiter } from "@/infrastructure/server/TokenBucketRateLimiter";
import type { EventRepository, RateLimiter, SecretKey } from "../ports";
import { PublishEvent } from "../PublishEvent";
import { GuildReadModel } from "../GuildReadModel";

export const T0 = 1_750_000_000;

export interface Actor {
  sk: SecretKey;
  pubkey: string;
}

/** Test wiring: real crypto + real use cases over an in-memory store and a controllable clock. */
export function createHarness(
  options: { repo?: EventRepository; limits?: { events?: RateLimiter; quests?: RateLimiter } } = {},
) {
  const repo = options.repo ?? new InMemoryEventRepository();
  const bus = new InMemoryEventBus();
  const crypto = new NostrToolsCrypto();
  const clock = new FixedClock(T0);
  const publisher = new PublishEvent({
    repo,
    bus,
    verifier: crypto,
    clock,
    logger: new SilentLogger(),
    limits: {
      events: options.limits?.events ?? new UnlimitedRateLimiter(),
      quests: options.limits?.quests ?? new UnlimitedRateLimiter(),
    },
  });
  const readModel = new GuildReadModel(repo, bus);

  const actor = (): Actor => {
    const sk = generateSecretKey();
    return { sk, pubkey: crypto.publicKey(sk) };
  };

  /** Signs (created_at defaults to the clock, ticking 1s per event so versions are ordered). */
  const sign = (template: EventTemplate, who: Actor, createdAt?: number): NostrEvent => {
    clock.advance(1);
    return crypto.sign({ ...template, created_at: createdAt ?? clock.now() }, who.sk);
  };

  const publish = (template: EventTemplate, who: Actor, createdAt?: number): Promise<PublishResultDTO> =>
    publisher.execute(sign(template, who, createdAt));

  const keeper = actor();
  const tavernAddress = makeAddress(KIND.TAVERN, keeper.pubkey, "general");

  const setup = async () => {
    const res = await publish(buildTavernEvent({ slug: "general", name: "The Rusty Tankard" }), keeper);
    if (!res.ok) throw new Error(res.message);
  };

  const draft = (overrides: Partial<QuestDraft> = {}): QuestDraft => ({
    title: "Fix my wobbly ceiling fan",
    description: "The fan above table six wobbles badly, please balance it.",
    category: "repairs",
    difficulty: "D",
    tavern: tavernAddress,
    rewards: { xp: 150, rep: 10, money: { amount: 50, currency: "MYR" } },
    ...overrides,
  });

  /** Posts a quest and returns the parsed entity (throws if rejected). */
  const postQuest = async (who: Actor, overrides: Partial<QuestDraft> = {}, dTag?: string): Promise<Quest> => {
    const event = sign(buildQuestEvent(draft(overrides), { dTag }), who);
    const res = await publisher.execute(event);
    if (!res.ok) throw new Error(res.message);
    return parseQuest(event)!;
  };

  return { repo, bus, crypto, clock, publisher, readModel, actor, sign, publish, keeper, tavernAddress, setup, draft, postQuest };
}

export type Harness = ReturnType<typeof createHarness>;
