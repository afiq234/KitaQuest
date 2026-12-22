import { useSearchParams } from "react-router";
import type { QuestSort } from "@/domain";
import { useCategories, useQuestSearch } from "../../../data/queries";
import { readFilters } from "../searchParams";

export function useSearchPresenter() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const categories = useCategories();
  const results = useQuestSearch({
    text: filters.q || undefined,
    category: filters.category ?? undefined,
    sort: filters.sort,
    status: filters.status,
    limit: 100,
  });

  const category = categories.data?.find((c) => c.slug === filters.category) ?? null;
  const heading = filters.q ? `Results for “${filters.q}”` : category ? category.name : "All quests";

  return {
    heading,
    categoryDescription: category?.description ?? null,
    sort: filters.sort,
    setSort: (sort: QuestSort) => {
      const next = new URLSearchParams(params);
      next.set("sort", sort);
      setParams(next);
    },
    results: results.data ?? [],
    count: results.data?.length ?? 0,
    loading: results.isPending,
    refreshing: results.isFetching && !results.isPending,
    error: results.error,
    retry: results.refetch,
  };
}

export type SearchViewModel = ReturnType<typeof useSearchPresenter>;
