import { useSearchParams } from "react-router";
import { to } from "../../routes";

/** Where to go after signing in: ?next= (same-site paths only) or home. */
export function useRedirectTarget(): string {
  const [params] = useSearchParams();
  const next = params.get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") && !next.startsWith("/register") ? next : to.home();
}
