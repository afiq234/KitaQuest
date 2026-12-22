/** Moderation state of a piece of content (today: quest listings). */
export type ModerationStatus = "pending" | "approved" | "rejected";

export interface ModerationRecord {
  /** quest address "30500:<pubkey>:<d>" */
  address: string;
  pubkey: string;
  status: ModerationStatus;
  /** reasons raised by the automated screener (e.g. "sexual", "political") */
  flags: string[];
  /** reason given by the reviewer when rejecting */
  reason?: string;
  /** "screener" for automatic decisions, otherwise the reviewing account's username */
  reviewedBy?: string;
  reviewedAt?: number;
  createdAt: number;
}

export interface ModerationRepository {
  get(address: string): Promise<ModerationRecord | undefined>;
  save(record: ModerationRecord): Promise<void>;
  all(): Promise<ModerationRecord[]>;
}

export type ScreenVerdict = "allow" | "review" | "block";

export interface ScreenResult {
  verdict: ScreenVerdict;
  /** categories that matched, e.g. ["sexual"] */
  flags: string[];
}

export interface ScreenInput {
  kind: "quest" | "comment" | "profile";
  text: string;
}

/**
 * Automated content screening. Today a keyword list; later a local AI agent
 * (e.g. an LLM classifier) can implement the same port without touching use cases.
 */
export interface ContentScreener {
  screen(input: ScreenInput): Promise<ScreenResult>;
}
