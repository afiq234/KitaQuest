import { finalizeEvent, getPublicKey, verifyEvent } from "nostr-tools/pure";
import type { EventTemplate, NostrEvent } from "@/models";
import type { EventSigner, SecretKey, SignatureVerifier } from "@/usecases/ports";

/** Signature verification and signing backed by nostr-tools (secp256k1 Schnorr, NIP-01 ids). */
export class NostrToolsCrypto implements SignatureVerifier, EventSigner {
  verify(event: NostrEvent): boolean {
    // copy the plain fields: nostr-tools caches verification results on the object itself
    const { id, pubkey, created_at, kind, tags, content, sig } = event;
    try {
      return verifyEvent({ id, pubkey, created_at, kind, tags, content, sig });
    } catch {
      return false;
    }
  }

  publicKey(secretKey: SecretKey): string {
    return getPublicKey(secretKey);
  }

  sign(template: EventTemplate, secretKey: SecretKey): NostrEvent {
    const { id, pubkey, created_at, kind, tags, content, sig } = finalizeEvent(
      { kind: template.kind, created_at: template.created_at, tags: template.tags, content: template.content },
      secretKey,
    );
    return { id, pubkey, created_at, kind, tags, content, sig };
  }
}
