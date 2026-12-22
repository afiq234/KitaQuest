import { Link as RadixLink } from "@radix-ui/themes";
import type { ComponentProps } from "react";
import { Link } from "react-router";

type Props = Omit<ComponentProps<typeof RadixLink>, "asChild" | "href"> & { to: string };

/** Radix-styled link that navigates with react-router. */
export function RouterLink({ to, children, ...rest }: Props) {
  return (
    <RadixLink asChild {...rest}>
      <Link to={to}>{children}</Link>
    </RadixLink>
  );
}
