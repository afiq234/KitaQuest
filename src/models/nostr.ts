/**
 * Minimal Nostr primitives (NIP-01). Pure types + helpers; no runtime deps.
 * Shapes are compatible with nostr-tools' Event / EventTemplate / Filter.
 */

export type Tag = string[];

export interface EventTemplate {
  kind: number;
  created_at: number;
  tags: Tag[];
  content: string;
}

export interface NostrEvent extends EventTemplate {
  id: string;
  pubkey: string;
  sig: string;
}

export interface NostrFilter {
  ids?: string[];
  authors?: string[];
  kinds?: number[];
  since?: number;
  until?: number;
  limit?: number;
  [tagFilter: `#${string}`]: string[] | undefined;
}

export const nowSeconds = (): number => Math.floor(Date.now() / 1000);

/** First value of the first tag with this name. */
export function getTagValue(event: Pick<EventTemplate, "tags">, name: string): string | undefined {
  return event.tags.find((t) => t[0] === name)?.[1];
}

/** All tags with this name. */
export function getTags(event: Pick<EventTemplate, "tags">, name: string): Tag[] {
  return event.tags.filter((t) => t[0] === name);
}

export const isReplaceableKind = (kind: number): boolean =>
  kind === 0 || kind === 3 || (kind >= 10000 && kind < 20000);

export const isAddressableKind = (kind: number): boolean => kind >= 30000 && kind < 40000;

/** "<kind>:<pubkey>:<d>" coordinate for addressable events. */
export function makeAddress(kind: number, pubkey: string, dTag: string): string {
  return `${kind}:${pubkey}:${dTag}`;
}

export function addressOf(event: Pick<NostrEvent, "kind" | "pubkey" | "tags">): string | undefined {
  if (!isAddressableKind(event.kind)) return undefined;
  return makeAddress(event.kind, event.pubkey, getTagValue(event, "d") ?? "");
}

export interface ParsedAddress {
  kind: number;
  pubkey: string;
  dTag: string;
}

export function parseAddress(address: string): ParsedAddress | null {
  const [kindStr, pubkey, ...rest] = address.split(":");
  const kind = Number(kindStr);
  if (!Number.isInteger(kind) || !pubkey || !/^[0-9a-f]{64}$/.test(pubkey)) return null;
  return { kind, pubkey, dTag: rest.join(":") };
}

export const isHex64 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

/** Random identifier for "d" tags (URL-safe, short). */
export function randomId(length = 10): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
