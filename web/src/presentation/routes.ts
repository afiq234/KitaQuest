import type { QuestRef } from "@/domain";

/** Every URL in the app. Pages link through these builders — never hand-written strings. */
export const paths = {
  home: "/",
  search: "/search",
  quest: "/quest/:giverId/:slug",
  post: "/sell",
  login: "/login",
  register: "/register",
  account: "/my",
  profile: "/u/:id",
  admin: "/admin",
} as const;

export const to = {
  home: () => paths.home,
  search: (params: { q?: string; category?: string; sort?: string; status?: string } = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
    return query ? `${paths.search}?${query}` : paths.search;
  },
  category: (slug: string) => to.search({ category: slug }),
  quest: (ref: QuestRef) => `/quest/${encodeURIComponent(ref.giverId)}/${encodeURIComponent(ref.slug)}`,
  post: () => paths.post,
  login: (next?: string) => (next ? `${paths.login}?next=${encodeURIComponent(next)}` : paths.login),
  register: (next?: string) => (next ? `${paths.register}?next=${encodeURIComponent(next)}` : paths.register),
  account: (tab?: "listings" | "jobs") => (tab ? `${paths.account}?tab=${tab}` : paths.account),
  profile: (id: string) => `/u/${encodeURIComponent(id)}`,
  admin: () => paths.admin,
};
