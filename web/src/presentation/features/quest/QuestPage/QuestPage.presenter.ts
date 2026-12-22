import { useParams } from "react-router";
import { QUEST_TYPES, type QuestRef, isAdmin } from "@/domain";
import { useQuestDetail } from "../../../data/queries";
import { useAccount } from "../../../stores/sessionStore";

export function useQuestPresenter() {
  const params = useParams();
  const ref: QuestRef = { giverId: params.giverId ?? "", slug: params.slug ?? "" };
  const account = useAccount();
  const query = useQuestDetail(ref);
  const quest = query.data ?? null;

  return {
    quest,
    loading: query.isPending,
    error: query.error,
    retry: query.refetch,
    notFound: query.isSuccess && quest === null,
    typeLabel: quest ? (QUEST_TYPES.find((t) => t.id === quest.type)?.label ?? quest.type) : "",
    /** moderation notice is shown to the quest giver / admins while a listing isn't live */
    moderationNotice: quest?.moderation && quest.moderation.status !== "approved" ? quest.moderation : null,
    viewerIsAdmin: isAdmin(account),
  };
}

export type QuestViewModel = ReturnType<typeof useQuestPresenter>;
