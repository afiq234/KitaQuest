import { useSearchParams } from "react-router";
import { useQuestSearch } from "../../../data/queries";
import { useAccount } from "../../../stores/sessionStore";

export type AccountTab = "listings" | "jobs";

export function useMyAccountPresenter() {
  const account = useAccount()!; // route is guarded by <RequireAuth>
  const [params, setParams] = useSearchParams();
  const tab: AccountTab = params.get("tab") === "jobs" ? "jobs" : "listings";

  const listings = useQuestSearch({ giverId: account.personId, status: "all", sort: "new", limit: 200 });
  const jobs = useQuestSearch({ assigneeId: account.personId, status: "all", sort: "new", limit: 200 });

  const items = listings.data ?? [];
  return {
    account,
    tab,
    setTab: (t: string) => setParams(t === "listings" ? {} : { tab: t }),
    listings: { items, loading: listings.isPending, error: listings.error },
    jobs: { items: jobs.data ?? [], loading: jobs.isPending, error: jobs.error },
    summary: {
      live: items.filter((q) => !q.moderation || q.moderation.status === "approved").length,
      pending: items.filter((q) => q.moderation?.status === "pending").length,
      rejected: items.filter((q) => q.moderation?.status === "rejected").length,
    },
  };
}

export type MyAccountViewModel = ReturnType<typeof useMyAccountPresenter>;
