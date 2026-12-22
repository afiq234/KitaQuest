import type { QuestDetail } from "@/domain";
import { useQuestMutations } from "../../../../data/mutations";
import { useAccount } from "../../../../stores/sessionStore";

/** A — the public Q&A thread and the comment operation. */
export function useQuestionsAbstraction(quest: QuestDetail) {
  return {
    comments: quest.comments,
    signedIn: useAccount() !== null,
    comment: useQuestMutations(quest.ref).comment,
  };
}
