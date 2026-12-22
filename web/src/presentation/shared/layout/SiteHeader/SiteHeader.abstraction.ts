import { isAdmin } from "@/domain";
import { useCategories } from "../../../data/queries";
import { useAccount } from "../../../stores/sessionStore";

/** A — the data the header shows: who is signed in and the category list. */
export function useSiteHeaderAbstraction() {
  const account = useAccount();
  const categories = useCategories();
  return {
    account,
    admin: isAdmin(account),
    categories: categories.data ?? [],
  };
}
