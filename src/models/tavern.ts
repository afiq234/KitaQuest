import { z } from "zod";
import { KIND } from "./kinds";
import { type EventTemplate, type NostrEvent, getTagValue, makeAddress, nowSeconds } from "./nostr";

/** A tavern is a NIP-72 community: a themed board (like a subreddit) where quests are posted. */
export interface Tavern {
  id: string;
  address: string;
  pubkey: string;
  slug: string;
  name: string;
  description: string;
  emoji: string;
  image?: string;
  moderators: string[];
  createdAt: number;
}

export const tavernDraftSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().max(500).default(""),
  emoji: z.string().trim().max(8).default("🍺"),
  image: z.url().optional(),
});

export type TavernDraft = z.input<typeof tavernDraftSchema>;

export function buildTavernEvent(draft: TavernDraft, moderators: string[] = []): EventTemplate {
  const d = tavernDraftSchema.parse(draft);
  const tags: string[][] = [
    ["d", d.slug],
    ["name", d.name],
    ["description", d.description],
    ["emoji", d.emoji],
    ["alt", `KitaQuest tavern: ${d.name}`],
  ];
  if (d.image) tags.push(["image", d.image]);
  for (const m of moderators) tags.push(["p", m, "", "moderator"]);
  return { kind: KIND.TAVERN, created_at: nowSeconds(), tags, content: "" };
}

export function parseTavern(event: NostrEvent): Tavern | null {
  if (event.kind !== KIND.TAVERN) return null;
  const slug = getTagValue(event, "d");
  const name = getTagValue(event, "name");
  if (!slug || !name) return null;
  return {
    id: event.id,
    address: makeAddress(KIND.TAVERN, event.pubkey, slug),
    pubkey: event.pubkey,
    slug,
    name,
    description: getTagValue(event, "description") ?? "",
    emoji: getTagValue(event, "emoji") || "🍺",
    image: getTagValue(event, "image") || undefined,
    moderators: [event.pubkey, ...event.tags.filter((t) => t[0] === "p" && t[3] === "moderator").map((t) => t[1])],
    createdAt: event.created_at,
  };
}
