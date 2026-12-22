import { Button } from "@radix-ui/themes";
import { Link } from "react-router";
import { to } from "../../routes";
import { usePageTitle } from "../../shared/hooks/usePageTitle";
import { EmptyState } from "../../shared/ui";

export function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <EmptyState
      title="We looked everywhere"
      description="This page doesn't exist."
      action={
        <Button asChild radius="full">
          <Link to={to.home()}>Back to home</Link>
        </Button>
      }
    />
  );
}
