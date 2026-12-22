import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { isAdmin } from "@/domain";
import { to } from "../../routes";
import { useAccount } from "../../stores/sessionStore";
import { EmptyState } from "../ui/States";

/** Sends guests to sign in, then back here. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const account = useAccount();
  const location = useLocation();
  if (!account) return <Navigate to={to.login(location.pathname + location.search)} replace />;
  return children;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const account = useAccount();
  const location = useLocation();
  if (!account) return <Navigate to={to.login(location.pathname)} replace />;
  if (!isAdmin(account)) return <EmptyState title="Admins only" description="You need an admin account to open this page." />;
  return children;
}
