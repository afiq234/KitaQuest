import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useAdminPresenter } from "./AdminPage.presenter";
import { AdminPageView } from "./AdminPage.view";

export function AdminPage() {
  usePageTitle("Admin");
  return <AdminPageView {...useAdminPresenter()} />;
}
