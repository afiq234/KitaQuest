import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useHomePresenter } from "./HomePage.presenter";
import { HomePageView } from "./HomePage.view";

export function HomePage() {
  usePageTitle();
  return <HomePageView {...useHomePresenter()} />;
}
