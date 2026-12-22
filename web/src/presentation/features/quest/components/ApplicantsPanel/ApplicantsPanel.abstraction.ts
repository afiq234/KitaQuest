import { type QuestDetail, availableActions } from "@/domain";
import { useQuestMutations } from "../../../../data/mutations";
import { useAccount } from "../../../../stores/sessionStore";

/** A — the applications and whether the visitor may assign one. */
export function useApplicantsAbstraction(quest: QuestDetail) {
  const account = useAccount();
  return {
    applications: quest.applications,
    assignee: quest.assignee,
    canAssign: availableActions(quest, account).includes("assign"),
    isGiver: account?.personId === quest.giver.id,
    assign: useQuestMutations(quest.ref).assign,
  };
}
