import type { EventTemplate, NostrEvent } from "@/models";

/** Checks an event's id hash and Schnorr signature. Must never throw. */
export interface SignatureVerifier {
  verify(event: NostrEvent): boolean;
}

/** Opaque secret key (32 bytes). */
export type SecretKey = Uint8Array;

/** Signs events on behalf of identities the node controls (node identity, demo NPCs). */
export interface EventSigner {
  publicKey(secretKey: SecretKey): string;
  sign(template: EventTemplate, secretKey: SecretKey): NostrEvent;
}
