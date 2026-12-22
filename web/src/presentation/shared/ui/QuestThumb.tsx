import type { QuestType } from "@/domain";

const TYPE_STYLE: Record<QuestType, { emoji: string; bg: string }> = {
  errands: { emoji: "🛒", bg: "#fff4e5" },
  repairs: { emoji: "🔧", bg: "#eaf2ff" },
  moving: { emoji: "📦", bg: "#f3ede6" },
  tutoring: { emoji: "📚", bg: "#eef7ee" },
  tech: { emoji: "💻", bg: "#ecf0ff" },
  gardening: { emoji: "🌱", bg: "#e9f7ef" },
  pets: { emoji: "🐾", bg: "#fdf0f5" },
  cleaning: { emoji: "🧽", bg: "#e8f8fb" },
  events: { emoji: "🎉", bg: "#fff0ea" },
  other: { emoji: "✨", bg: "#f2f2f4" },
};

/** Listing image placeholder (quests have no photos yet). */
export function QuestThumb({ type, size = 160, emoji }: { type: QuestType; size?: number | "fill"; emoji?: string }) {
  const style = TYPE_STYLE[type] ?? TYPE_STYLE.other;
  const fill = size === "fill";
  return (
    <div
      className="quest-thumb"
      aria-hidden
      style={{
        background: style.bg,
        width: fill ? "100%" : size,
        height: fill ? undefined : size,
        aspectRatio: fill ? "1 / 1" : undefined,
        fontSize: fill ? "clamp(48px, 10vw, 120px)" : Math.round((size as number) * 0.42),
      }}
    >
      {emoji ?? style.emoji}
    </div>
  );
}
