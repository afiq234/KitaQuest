import type { QuestDetail } from "@/domain";
import { useQuestionsControl } from "./QuestionsPanel.control";
import { QuestionsPanelPresentation } from "./QuestionsPanel.presentation";

/** PAC agent: public questions & answers about a quest. */
export function QuestionsPanel({ quest }: { quest: QuestDetail }) {
  return <QuestionsPanelPresentation {...useQuestionsControl(quest)} />;
}
