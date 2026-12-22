import type { ModerationStatus } from "@/domain";
import { useModerationQueueControl } from "./ModerationQueue.control";
import { ModerationQueuePresentation } from "./ModerationQueue.presentation";

/**
 * PAC agent: review queue for one moderation status.
 * The automated screener (backend) pre-flags listings; a future local-AI reviewer
 * would act through the same backend review endpoint.
 */
export function ModerationQueue({ status }: { status: ModerationStatus }) {
  return <ModerationQueuePresentation {...useModerationQueueControl(status)} />;
}
