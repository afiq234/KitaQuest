import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useSearchPresenter } from "./SearchPage.presenter";
import { SearchPageView } from "./SearchPage.view";

export function SearchPage() {
  const vm = useSearchPresenter();
  usePageTitle(vm.heading);
  return <SearchPageView {...vm} />;
}
