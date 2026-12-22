import type { QuestSort, QuestStatusFilter } from "@/domain";

export const SORT_OPTIONS: { value: QuestSort; label: string }[] = [
  { value: "hot", label: "Best match" },
  { value: "new", label: "Newly listed" },
  { value: "rewards", label: "Highest reward" },
  { value: "top", label: "Most popular" },
];

export const STATUS_OPTIONS: { value: QuestStatusFilter; label: string }[] = [
  { value: "open", label: "Open to apply" },
  { value: "active", label: "Open & in progress" },
  { value: "all", label: "All (incl. finished)" },
];

const SORTS = new Set(SORT_OPTIONS.map((o) => o.value));
const STATUSES = new Set(STATUS_OPTIONS.map((o) => o.value));

export interface SearchFilters {
  q: string;
  category: string | null;
  sort: QuestSort;
  status: QuestStatusFilter;
}

export function readFilters(params: URLSearchParams): SearchFilters {
  const sort = params.get("sort") as QuestSort | null;
  const status = params.get("status") as QuestStatusFilter | null;
  return {
    q: params.get("q") ?? "",
    category: params.get("category"),
    sort: sort && SORTS.has(sort) ? sort : "hot",
    status: status && STATUSES.has(status) ? status : "active",
  };
}
