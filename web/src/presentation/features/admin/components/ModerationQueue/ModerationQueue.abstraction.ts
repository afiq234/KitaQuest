import type { ModerationStatus } from "@/domain";
import { useReviewListing } from "../../../../data/mutations";
import { useModerationQueue } from "../../../../data/queries";

/** A — the queue for one status + the review operations. */
export function useModerationQueueAbstraction(status: ModerationStatus) {
  const queue = useModerationQueue(status);
  const { approve, reject } = useReviewListing();
  return { queue, approve, reject };
}
