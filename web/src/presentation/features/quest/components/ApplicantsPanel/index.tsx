import type { QuestDetail } from "@/domain";
import { useApplicantsControl } from "./ApplicantsPanel.control";
import { ApplicantsPanelPresentation } from "./ApplicantsPanel.presentation";

/** PAC agent: list of applicants; the quest giver can pick one. */
export function ApplicantsPanel({ quest }: { quest: QuestDetail }) {
  return <ApplicantsPanelPresentation {...useApplicantsControl(quest)} />;
}
