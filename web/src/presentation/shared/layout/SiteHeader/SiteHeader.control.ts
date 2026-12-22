import { type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useAuthMutations } from "../../../data/mutations";
import { paths, to } from "../../../routes";
import { useSiteHeaderAbstraction } from "./SiteHeader.abstraction";

/** C — turns header events (search, sign out) into navigation / mutations and feeds the presentation. */
export function useSiteHeaderControl() {
  const data = useSiteHeaderAbstraction();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { logout } = useAuthMutations();

  const onSearchPage = location.pathname === paths.search;
  const [text, setText] = useState(onSearchPage ? (params.get("q") ?? "") : "");
  const [category, setCategory] = useState(onSearchPage ? (params.get("category") ?? "all") : "all");

  // keep the search box in sync when the URL changes (back/forward, category links)
  useEffect(() => {
    if (!onSearchPage) return;
    setText(params.get("q") ?? "");
    setCategory(params.get("category") ?? "all");
  }, [onSearchPage, params]);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(to.search({ q: text.trim() || undefined, category: category === "all" ? undefined : category }));
  };

  const signOut = () => logout.mutate(undefined, { onSettled: () => navigate(to.home()) });

  return {
    ...data,
    search: { text, setText, category, setCategory, submit: submitSearch },
    signOut,
    signingOut: logout.isPending,
    currentPath: location.pathname + location.search,
  };
}

export type SiteHeaderProps = ReturnType<typeof useSiteHeaderControl>;
