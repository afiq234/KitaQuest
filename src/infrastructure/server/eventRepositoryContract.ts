import { generateSecretKey } from "nostr-tools/pure";
import type { EventTemplate, NostrEvent } from "@/models";
import type { EventRepository } from "@/usecases/ports";
import { NostrToolsCrypto } from "./NostrToolsCrypto";

/** Shared behaviour every EventRepository implementation must satisfy. */
export function describeEventRepositoryContract(name: string, create: () => EventRepository): void {
  describe(`${name} (EventRepository contract)`, () => {
    const crypto = new NostrToolsCrypto();
    const alice = generateSecretKey();
    const bob = generateSecretKey();
    const ev = (t: Partial<EventTemplate>, sk = alice): NostrEvent =>
      crypto.sign({ kind: 1111, created_at: 1000, tags: [], content: "x", ...t }, sk);
    let repo: EventRepository;
    beforeEach(() => {
      repo = create();
    });
    afterEach(() => repo.close());

    it("saves, detects duplicates and fetches by id", async () => {
      const e = ev({});
      expect(await repo.save(e)).toEqual({ status: "saved" });
      expect(await repo.save(e)).toEqual({ status: "duplicate" });
      expect(await repo.getById(e.id)).toEqual(e);
    });

    it("keeps only the latest addressable version, with history", async () => {
      const v1 = ev({ kind: 30500, created_at: 100, tags: [["d", "q"]] });
      const v2 = ev({ kind: 30500, created_at: 200, tags: [["d", "q"]] });
      const stale = ev({ kind: 30500, created_at: 150, tags: [["d", "q"]] });
      await repo.save(v1);
      expect(await repo.save(v2)).toEqual({ status: "saved" });
      expect(await repo.save(stale)).toEqual({ status: "stale" });
      const address = `30500:${v1.pubkey}:q`;
      expect((await repo.getByAddress(address))?.id).toBe(v2.id);
      expect(await repo.query([{ kinds: [30500] }])).toEqual([v2]);
      expect((await repo.listVersions(30500)).map((e) => e.id)).toEqual([v1.id, v2.id]);
    });

    it("replaces kind 0 per pubkey", async () => {
      await repo.save(ev({ kind: 0, created_at: 1, content: "{}" }));
      const newer = ev({ kind: 0, created_at: 2, content: "{}" });
      await repo.save(newer);
      expect(await repo.query([{ kinds: [0] }])).toEqual([newer]);
    });

    it("queries by ids, authors, kinds, time, tags and limit (newest first)", async () => {
      const a = ev({ created_at: 10, tags: [["A", "30500:x:q"], ["p", "p1"]] });
      const b = ev({ created_at: 20, tags: [["a", "30500:x:q"]] });
      const c = ev({ kind: 7, created_at: 30, content: "+", tags: [["a", "30500:x:q"]] }, bob);
      for (const e of [a, b, c]) await repo.save(e);
      expect((await repo.query([{}])).map((e) => e.id)).toEqual([c.id, b.id, a.id]);
      expect(await repo.query([{ "#a": ["30500:x:q"], kinds: [1111] }])).toEqual([b]);
      expect(await repo.query([{ "#A": ["30500:x:q"] }, { ids: [c.id] }])).toEqual([c, a]);
      expect(await repo.query([{ authors: [c.pubkey] }])).toEqual([c]);
      expect(await repo.query([{ since: 15, until: 25 }])).toEqual([b]);
      expect(await repo.query([{ limit: 1 }])).toEqual([c]);
      expect(await repo.query([{ ids: [] }])).toEqual([]);
    });

    it("deletes only events owned by the requester", async () => {
      const mine = ev({});
      const theirs = ev({}, bob);
      await repo.save(mine);
      await repo.save(theirs);
      expect(await repo.deleteOwned([mine.id, theirs.id], mine.pubkey)).toEqual([mine.id]);
      expect(await repo.getById(mine.id)).toBeUndefined();
      expect(await repo.getById(theirs.id)).toBeDefined();
      expect(await repo.query([{ "#p": ["p1"] }])).toEqual([]);
    });
  });
}
