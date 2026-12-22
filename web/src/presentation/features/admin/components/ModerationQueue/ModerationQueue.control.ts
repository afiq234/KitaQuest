import { useState } from "react";
import type { ModerationStatus, QuestRef, QuestSummary } from "@/domain";
import { useModerationQueueAbstraction } from "./ModerationQueue.abstraction";

const key = (ref: QuestRef) => `${ref.giverId}:${ref.slug}`;

/** C — approve / reject handlers, the reject-reason dialog and per-row pending state. */
export function useModerationQueueControl(status: ModerationStatus) {
  const { queue, approve, reject } = useModerationQueueAbstraction(status);
  const [rejecting, setRejecting] = useState<QuestSummary | null>(null);
  const [reason, setReason] = useState("");

  const busyKey = approve.isPending && approve.variables ? key(approve.variables) : reject.isPending && reject.variables ? key(reject.variables.ref) : null;

  return {
    status,
    items: queue.data ?? [],
    loading: queue.isPending,
    error: queue.error,
    retry: queue.refetch,
    isBusy: (ref: QuestRef) => busyKey === key(ref),
    approve: (ref: QuestRef) => approve.mutate(ref),
    approveError: approve.error,
    rejectDialog: {
      quest: rejecting,
      reason,
      setReason,
      open: (quest: QuestSummary) => {
        reject.reset();
        setReason("");
        setRejecting(quest);
      },
      close: () => setRejecting(null),
      confirm: () => rejecting && reject.mutate({ ref: rejecting.ref, reason }, { onSuccess: () => setRejecting(null) }),
      pending: reject.isPending,
      error: reject.error,
    },
  };
}

export type ModerationQueueProps = ReturnType<typeof useModerationQueueControl>;
