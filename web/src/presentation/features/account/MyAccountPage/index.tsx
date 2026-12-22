import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useMyAccountPresenter } from "./MyAccountPage.presenter";
import { MyAccountPageView } from "./MyAccountPage.view";

export function MyAccountPage() {
  usePageTitle("My KitaQuest");
  return <MyAccountPageView {...useMyAccountPresenter()} />;
}
