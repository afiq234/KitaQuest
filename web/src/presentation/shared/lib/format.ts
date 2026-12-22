import type { Money, Rewards } from "@/domain";

const CURRENCY_PREFIX: Record<string, string> = { MYR: "RM ", USD: "US $", SGD: "S$ ", IDR: "Rp ", SATS: "" };

export function formatMoney(m: Money): string {
  if (m.currency === "SATS") return `${m.amount.toLocaleString()} sats`;
  return `${CURRENCY_PREFIX[m.currency] ?? ""}${m.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

/** The headline "price" of a quest, eBay-style: money if any, otherwise XP. */
export function headlineReward(r: Rewards): string {
  return r.money ? formatMoney(r.money) : `${r.xp.toLocaleString()} XP`;
}

export function secondaryRewards(r: Rewards): string {
  const parts: string[] = [];
  if (r.money) parts.push(`+${r.xp} XP`);
  if (r.rep) parts.push(`+${r.rep} rep`);
  if (r.item) parts.push(r.item);
  return parts.join(" · ");
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export function timeAgo(date: Date, now = Date.now()): string {
  const diff = (date.getTime() - now) / 1000;
  for (const [unit, seconds] of UNITS) if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit);
  return "just now";
}

/** "2d 4h left" / "Ended" */
export function timeLeft(deadline: Date, now = Date.now()): string {
  const s = Math.floor((deadline.getTime() - now) / 1000);
  if (s <= 0) return "Ended";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

export const formatDate = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
