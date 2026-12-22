import type { ModerationRepository, ModerationStatus, QuestRef } from "@/domain";
import { requireText } from "./validate";

/**
 * Admin moderation. Today a person reviews the queue; later an automated (local AI) reviewer
 * can call the same review() on the backend — the UI keeps working unchanged.
 */
export function createModerationUseCases(repo: ModerationRepository) {
  return {
    queue: (status: ModerationStatus) => repo.queue(status),
    counts: () => repo.counts(),
    approve: (ref: QuestRef) => repo.review(ref, { decision: "approve" }),
    reject: (ref: QuestRef, reason: string) => repo.review(ref, { decision: "reject", reason: requireText(reason, "Give a reason", 300) }),
    accounts: () => repo.accounts(),
  };
}
