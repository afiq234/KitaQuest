import type { ContentScreener, ScreenInput, ScreenResult } from "@/usecases/ports";

/**
 * Placeholder screener: a small keyword list per category.
 * - "block" categories are refused outright;
 * - "review" categories are flagged for the admin.
 * Swap for a local AI classifier (same ContentScreener port) when it is ready.
 */
const RULES: { flag: string; verdict: "block" | "review"; words: string[] }[] = [
  {
    flag: "sexual",
    verdict: "block",
    words: ["porn", "porno", "pornography", "xxx", "nude", "nudes", "onlyfans", "escort", "sex video", "sexual service", "camgirl"],
  },
  {
    flag: "political",
    verdict: "review",
    words: ["election", "vote for", "campaign", "political party", "propaganda", "protest", "rally", "candidate", "parliament"],
  },
  {
    flag: "inappropriate",
    verdict: "review",
    words: ["drugs", "weed", "gambling", "betting", "casino", "weapon", "gun", "fake id", "hack account", "scam"],
  },
];

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COMPILED = RULES.map((rule) => ({
  ...rule,
  pattern: new RegExp(`\\b(${rule.words.map(escape).join("|")})\\b`, "i"),
}));

export class KeywordContentScreener implements ContentScreener {
  async screen(input: ScreenInput): Promise<ScreenResult> {
    const flags: string[] = [];
    let verdict: ScreenResult["verdict"] = "allow";
    for (const rule of COMPILED) {
      if (!rule.pattern.test(input.text)) continue;
      flags.push(rule.flag);
      if (rule.verdict === "block") verdict = "block";
      else if (verdict === "allow") verdict = "review";
    }
    return { verdict, flags };
  }
}
