import { Link, Navigate } from "@tanstack/react-router";
import { LobbyExample } from "@/components/lobby-example";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { SuggestExample } from "@/features/landing/components/suggest-example";
import { VotingExample } from "@/features/landing/components/voting-example";
import type { Sticker } from "@/lib/api-types";
import { useAuth } from "@/lib/auth";
import { stickerLabels, stickerUrl } from "@/lib/stickers";

export function LandingPage() {
  // Não espera a sessão: a página já sai pronta do servidor, e quem tem conta é levado aos grupos.
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/groups" replace />;

  return (
    <div className="app-page min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <span className="brand-wordmark">Fillobby</span>
        <div className="flex items-center gap-1">
          <ThemeToggle compact className="text-muted-foreground" />
          <Button asChild variant="outline">
            <Link to="/login">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 pb-16 sm:px-6 lg:space-y-28 lg:pb-24">
        <section
          aria-labelledby="landing-title"
          className="grid items-center gap-5 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-2 lg:gap-16"
        >
          <LobbyExample className="lg:order-last" />
          <div>
            <h1
              id="landing-title"
              className="text-4xl font-extrabold leading-none tracking-tight text-balance sm:text-5xl lg:text-7xl"
            >
              Encheu a página, começou a partida.
            </h1>
            <p className="mt-3 max-w-md text-pretty lg:mt-6 lg:text-lg">
              Cada amigo é uma figurinha. Vocês sugerem, votam e veem quem está pronto para jogar.
            </p>
            <Button asChild size="lg" className="mt-4 w-full sm:w-auto lg:mt-8">
              <Link to="/register">Criar meu grupo</Link>
            </Button>
          </div>
        </section>

        <div className="grid gap-16 lg:grid-cols-2">
          <SuggestExample />
          <VotingExample />
        </div>

        <section aria-labelledby="stickers-title" className="lg:text-center">
          <h2 id="stickers-title" className="page-heading">
            Qual delas é você?
          </h2>
          <p className="mt-2 max-w-md lg:mx-auto">
            Escolha sua figurinha no perfil e mande o link do convite. O resto da galera cola
            depois.
          </p>
          <ul className="mt-6 grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6">
            {(Object.keys(stickerLabels) as Sticker[]).map((sticker) => (
              <li key={sticker} className="flex flex-col items-center text-center text-sm">
                <img src={stickerUrl(sticker)} alt="" loading="lazy" className="h-20 w-20" />
                {stickerLabels[sticker]}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-8 w-full sm:w-auto">
            <Link to="/register">Criar minha conta</Link>
          </Button>
        </section>
      </main>
    </div>
  );
}
