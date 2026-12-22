import { useSearchParams } from "react-router";
import type { ModerationStatus } from "@/domain";
import { useAccounts, useModerationCounts } from "../../../data/queries";

export type AdminTab = ModerationStatus | "accounts";
const TABS: AdminTab[] = ["pending", "approved", "rejected", "accounts"];

export function useAdminPresenter() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab") as AdminTab | null;
  const tab: AdminTab = requested && TABS.includes(requested) ? requested : "pending";
  const counts = useModerationCounts();
  const accounts = useAccounts();

  return {
    tab,
    setTab: (t: string) => setParams(t === "pending" ? {} : { tab: t }),
    counts: counts.data ?? { pending: 0, approved: 0, rejected: 0 },
    accounts: accounts.data ?? [],
    accountsLoading: accounts.isPending,
    accountsError: accounts.error,
  };
}

export type AdminViewModel = ReturnType<typeof useAdminPresenter>;
