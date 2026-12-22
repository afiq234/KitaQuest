import { useSearchParams } from "react-router";
import { useCategories } from "../../../../data/queries";
import { readFilters } from "../../searchParams";

/** A — current filters (from the URL) and the category catalogue. */
export function useFilterSidebarAbstraction() {
  const [params, setParams] = useSearchParams();
  const categories = useCategories();
  return { filters: readFilters(params), params, setParams, categories: categories.data ?? [] };
}
