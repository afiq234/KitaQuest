import type { QuestDetail } from "@/domain";
import { useApplicantsAbstraction } from "./ApplicantsPanel.abstraction";

/** C — maps "Choose" clicks to the assign mutation and tracks which applicant is being assigned. */
export function useApplicantsControl(quest: QuestDetail) {
  const { applications, assignee, canAssign, isGiver, assign } = useApplicantsAbstraction(quest);
  return {
    applications,
    assigneeId: assignee?.id ?? null,
    canAssign,
    // messages are meant for the quest giver; others only see who applied
    showMessages: isGiver,
    choose: (personId: string) => assign.mutate(personId),
    choosingId: assign.isPending ? (assign.variables ?? null) : null,
    error: assign.error,
  };
}

export type ApplicantsPanelProps = ReturnType<typeof useApplicantsControl>;
