import { Link, Navigate } from "@tanstack/react-router";
import { ArrowRight, Check, Gamepad2 } from "lucide-react";
import { FaPlaystation, FaSteam, FaWindows, FaXbox } from "react-icons/fa6";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoLoop, type LogoItem } from "@/features/landing/components/logo-loop";
import MoltenMetal from "@/features/landing/components/molten-metal";

const platformLogos: LogoItem[] = [
  {
    node: <FaWindows />,
    title: "PC",
    ariaLabel: "PC",
  },
  {
    node: <FaXbox />,
    title: "Xbox",
    ariaLabel: "Xbox",
  },
  {
    node: <FaPlaystation />,
    title: "PlayStation",
    ariaLabel: "PlayStation",
  },
  {
    node: <Gamepad2 />,
    title: "Nintendo Switch",
    ariaLabel: "Nintendo Switch",
  },
  {
    node: <FaSteam />,
    title: "Steam",
    ariaLabel: "Steam",
  },
];

export function LandingPage() {
  // Não espera a sessão: a página já sai pronta do servidor, e quem tem conta é levado aos grupos.
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/groups" replace />;

  return (
    <div className="app-page min-h-screen">
      <main>
        <section className="w-full">
          <div className="dark relative isolate flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
            <MoltenMetal className="pointer-events-none absolute inset-0" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,#15161E1A_0%,#15161E3D_42%,#15161E7A_100%)]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-[linear-gradient(to_bottom,#15161E00,#15161E66_100%)]" />

            <header className="relative z-10">
              <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
                <span className="brand-wordmark text-white">Fillobby</span>
                <div className="flex gap-2">
                  <Button
                    asChild
                    variant="ghost"
                    className="text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link to="/login">Entrar</Link>
                  </Button>
                  <Button
                    asChild
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Link to="/register">Criar conta</Link>
                  </Button>
                </div>
              </div>
            </header>

            <div className="page-enter relative z-10 mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
              <p className="eyebrow text-primary">O lobby antes da partida</p>
              <h1 className="mt-5 max-w-[16ch] text-4xl font-bold leading-[0.96] tracking-[-0.055em] text-balance sm:max-w-none sm:text-6xl lg:text-7xl">
                Seus amigos. Seus jogos. Uma escolha simples.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-foreground/72 sm:text-lg">
                Organize a fila, reúna os votos e descubra quem está pronto para jogar, tudo no
                mesmo lobby.
              </p>
              <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto"
                >
                  <Link to="/register">
                    Criar meu grupo <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="w-full border-foreground/28 bg-background/35 text-foreground hover:bg-foreground/10 hover:text-foreground sm:w-auto"
                >
                  <Link to="/login">Já tenho uma conta</Link>
                </Button>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-foreground/60">
                <Check className="h-4 w-4 text-primary" />
                Convide a galera por código
              </p>
              <LogoLoop
                logos={platformLogos}
                speed={52}
                logoHeight={28}
                gap={56}
                hoverSpeed={0}
                fadeOut
                fadeOutColor="#15161E"
                scaleOnHover
                ariaLabel="Plataformas em que o grupo pode jogar"
                className="mx-auto mt-12 w-full min-w-0 max-w-5xl sm:mt-16 lg:mt-20"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
