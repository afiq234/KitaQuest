import { useParams } from "react-router";
import { RANK_TITLE } from "@/domain";
import { useAdventurer, useQuestSearch } from "../../../data/queries";
import { useAccount } from "../../../stores/sessionStore";

export function useProfilePresenter() {
  const id = useParams().id ?? "";
  const adventurer = useAdventurer(id);
  const listings = useQuestSearch({ giverId: id, status: "active", sort: "new", limit: 50 });
  const account = useAccount();
  const a = adventurer.data ?? null;

  return {
    adventurer: a,
    rankTitle: a ? RANK_TITLE[a.progress.rank] : "",
    isMe: account?.personId === id,
    loading: adventurer.isPending,
    error: adventurer.error,
    listings: listings.data ?? [],
    listingsLoading: listings.isPending,
  };
}

export type ProfileViewModel = ReturnType<typeof useProfilePresenter>;
