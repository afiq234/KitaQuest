import { useFilterSidebarAbstraction } from "./FilterSidebar.abstraction";

/** C — writes filter choices back to the URL (the URL is the single source of truth for search). */
export function useFilterSidebarControl() {
  const { filters, params, setParams, categories } = useFilterSidebarAbstraction();

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  return {
    categories,
    selectedCategory: filters.category ?? "all",
    selectedStatus: filters.status,
    selectCategory: (slug: string) => update("category", slug === "all" ? null : slug),
    selectStatus: (status: string) => update("status", status),
    clearAll: () => setParams(filters.q ? { q: filters.q } : {}),
  };
}

export type FilterSidebarProps = ReturnType<typeof useFilterSidebarControl>;
