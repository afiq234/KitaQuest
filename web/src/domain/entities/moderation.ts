export type ModerationStatus = "pending" | "approved" | "rejected";

export interface Moderation {
  status: ModerationStatus;
  /** categories raised by automated screening, e.g. "political" */
  flags: string[];
  reason?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
}

export type ModerationDecision = { decision: "approve" } | { decision: "reject"; reason: string };
