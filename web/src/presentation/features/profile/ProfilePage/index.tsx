import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useProfilePresenter } from "./ProfilePage.presenter";
import { ProfilePageView } from "./ProfilePage.view";

export function ProfilePage() {
  const vm = useProfilePresenter();
  usePageTitle(vm.adventurer?.name ?? "Adventurer");
  return <ProfilePageView {...vm} />;
}
