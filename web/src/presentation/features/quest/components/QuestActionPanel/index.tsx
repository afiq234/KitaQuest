import type { QuestDetail } from "@/domain";
import { useQuestActionControl } from "./QuestActionPanel.control";
import { QuestActionPanelPresentation } from "./QuestActionPanel.presentation";

/** PAC agent: the quest's primary actions (apply / submit / complete / cancel / vote). */
export function QuestActionPanel({ quest }: { quest: QuestDetail }) {
  return <QuestActionPanelPresentation {...useQuestActionControl(quest)} />;
}
