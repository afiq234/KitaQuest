import { useSiteHeaderControl } from "./SiteHeader.control";
import { SiteHeaderPresentation } from "./SiteHeader.presentation";

/** PAC agent: Abstraction (session + categories) → Control (search, sign out) → Presentation. */
export function SiteHeader() {
  return <SiteHeaderPresentation {...useSiteHeaderControl()} />;
}
