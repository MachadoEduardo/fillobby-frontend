import { Button } from "@/components/ui/button";

export function DataRefreshStatus({
  updatedAt,
  error,
  fetching,
  onRefresh,
}: {
  updatedAt: number;
  error: boolean;
  fetching: boolean;
  onRefresh: () => void;
}) {
  if (!updatedAt) return null;

  const updated = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(updatedAt);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>Atualizado em {updated}</span>
      {error && <span role="status">Falha ao atualizar; exibindo dados anteriores.</span>}
      <Button type="button" variant="ghost" size="sm" disabled={fetching} onClick={onRefresh}>
        {fetching ? "Atualizando..." : "Atualizar"}
      </Button>
    </div>
  );
}
