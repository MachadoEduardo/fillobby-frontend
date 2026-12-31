import { Button } from "@/components/ui/button";

export function SessionUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div role="alert" className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível conectar
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          O servidor pode estar iniciando, o que leva cerca de 1 minuto. Aguarde um pouco e tente
          novamente.
        </p>
        <Button className="mt-6" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    </main>
  );
}
