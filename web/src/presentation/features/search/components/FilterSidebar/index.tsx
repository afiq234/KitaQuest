import { useFilterSidebarControl } from "./FilterSidebar.control";
import { FilterSidebarPresentation } from "./FilterSidebar.presentation";

/** PAC agent: refinement filters for the search page. */
export function FilterSidebar() {
  return <FilterSidebarPresentation {...useFilterSidebarControl()} />;
}
