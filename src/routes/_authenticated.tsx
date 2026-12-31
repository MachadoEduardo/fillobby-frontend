import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { SessionUnavailable } from "@/features/auth/components/session-unavailable";
import { EmailVerificationNotice } from "@/features/auth/components/email-verification-notice";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { isAuthenticated, isLoading, isSessionUnavailable, user, logout, refresh } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isSessionUnavailable)
      navigate({ to: "/login", replace: true });
  }, [isAuthenticated, isLoading, isSessionUnavailable, navigate]);

  if (!isLoading && !isAuthenticated && isSessionUnavailable) {
    return <SessionUnavailable onRetry={refresh} />;
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      /* Clear local state even if the API is unavailable. */
    }
    navigate({ to: "/login", replace: true });
  }

  return (
    <AppShell user={user} onLogout={handleLogout}>
      {user && !user.emailVerified && <EmailVerificationNotice />}
      <Outlet />
    </AppShell>
  );
}
