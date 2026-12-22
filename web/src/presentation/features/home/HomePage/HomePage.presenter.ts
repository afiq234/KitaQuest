import { useCategories, useQuestSearch, useRecentActivity, useTopAdventurers } from "../../../data/queries";
import { useAccount } from "../../../stores/sessionStore";

/** Presenter (MVP): asks the model for the home page data and shapes it into a view model. */
export function useHomePresenter() {
  const account = useAccount();
  const categories = useCategories();
  const topRewards = useQuestSearch({ sort: "rewards", status: "open", limit: 6 });
  const fresh = useQuestSearch({ sort: "new", status: "open", limit: 12 });
  const adventurers = useTopAdventurers(5);
  const activity = useRecentActivity(8);

  return {
    greetingName: account?.displayName ?? null,
    activity: { items: activity.data ?? [], loading: activity.isPending, error: activity.error, retry: activity.refetch },
    categories: { items: categories.data ?? [], loading: categories.isPending, error: categories.error },
    topRewards: { items: topRewards.data ?? [], loading: topRewards.isPending, error: topRewards.error, retry: topRewards.refetch },
    fresh: { items: fresh.data ?? [], loading: fresh.isPending, error: fresh.error, retry: fresh.refetch },
    adventurers: adventurers.data ?? [],
  };
}

export type HomeViewModel = ReturnType<typeof useHomePresenter>;
