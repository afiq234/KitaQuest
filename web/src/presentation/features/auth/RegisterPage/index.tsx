import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useRegisterPresenter } from "./RegisterPage.presenter";
import { RegisterPageView } from "./RegisterPage.view";

export function RegisterPage() {
  usePageTitle("Register");
  return <RegisterPageView {...useRegisterPresenter()} />;
}
