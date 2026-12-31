import { Navigate } from "@tanstack/react-router";

/** Destino de quem já está na conta: de volta ao convite, se veio de um, ou aos grupos. */
export function SignedInRedirect({ inviteCode }: { inviteCode?: string }) {
  if (inviteCode) return <Navigate to="/invite/$code" params={{ code: inviteCode }} replace />;
  return <Navigate to="/groups" replace />;
}
