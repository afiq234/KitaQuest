import { z } from "zod";
import { KIND } from "./kinds";
import { type EventTemplate, type NostrEvent, nowSeconds } from "./nostr";

export interface Profile {
  pubkey: string;
  name: string;
  about?: string;
  picture?: string;
  updatedAt: number;
}

export const profileDraftSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(40),
  about: z.string().trim().max(300).optional(),
  picture: z.url().optional(),
});

export type ProfileDraft = z.infer<typeof profileDraftSchema>;

export function buildProfileEvent(draft: ProfileDraft): EventTemplate {
  const d = profileDraftSchema.parse(draft);
  const content: Record<string, string> = { name: d.name, display_name: d.name };
  if (d.about) content.about = d.about;
  if (d.picture) content.picture = d.picture;
  return { kind: KIND.PROFILE, created_at: nowSeconds(), tags: [], content: JSON.stringify(content) };
}

export function parseProfile(event: NostrEvent): Profile | null {
  if (event.kind !== KIND.PROFILE) return null;
  try {
    const raw = JSON.parse(event.content) as Record<string, unknown>;
    const name = String(raw.display_name || raw.name || "").trim();
    return {
      pubkey: event.pubkey,
      name: name || shortName(event.pubkey),
      about: typeof raw.about === "string" ? raw.about : undefined,
      picture: typeof raw.picture === "string" ? raw.picture : undefined,
      updatedAt: event.created_at,
    };
  } catch {
    return null;
  }
}

/** Fallback display name for pubkeys without a profile. */
export function shortName(pubkey: string): string {
  return `adventurer-${pubkey.slice(0, 6)}`;
}
