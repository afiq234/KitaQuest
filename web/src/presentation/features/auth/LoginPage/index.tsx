import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useLoginPresenter } from "./LoginPage.presenter";
import { LoginPageView } from "./LoginPage.view";

export function LoginPage() {
  usePageTitle("Sign in");
  return <LoginPageView {...useLoginPresenter()} />;
}
