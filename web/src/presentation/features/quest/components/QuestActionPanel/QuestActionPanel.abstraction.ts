import { type QuestDetail, availableActions, questRole } from "@/domain";
import { useQuestMutations } from "../../../../data/mutations";
import { useAccount } from "../../../../stores/sessionStore";

/** A — who the visitor is relative to the quest, what the rules allow, and the write operations. */
export function useQuestActionAbstraction(quest: QuestDetail) {
  const account = useAccount();
  return {
    account,
    role: questRole(quest, account),
    actions: availableActions(quest, account),
    mutations: useQuestMutations(quest.ref),
  };
}
