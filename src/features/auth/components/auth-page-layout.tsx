import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LobbyExample, LobbyStrip } from "@/components/lobby-example";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthPageLayoutProps = {
  title: string;
  description?: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthPageLayout({ title, description, children, footer }: AuthPageLayoutProps) {
  return (
    <div className="app-page min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="brand-wordmark">Fillobby</span>
        </Link>
        <ThemeToggle compact className="text-muted-foreground" />
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-24 px-4 pb-10 sm:px-6 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
        <LobbyExample className="hidden lg:block" />
        <section className="w-full max-w-md justify-self-center" aria-labelledby="auth-title">
          <LobbyStrip className="mb-5 lg:hidden" />
          <h1
            id="auth-title"
            className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl"
          >
            {title}
          </h1>
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
          <div className="mt-5">{children}</div>
          <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>
        </section>
      </main>
    </div>
  );
}
