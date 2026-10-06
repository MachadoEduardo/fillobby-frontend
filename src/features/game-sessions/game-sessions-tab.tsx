import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { DataRefreshStatus } from "@/components/data-refresh-status";
import { getGroupLoadErrorMessage } from "@/features/groups/group-errors";
import type { Group } from "@/lib/api-types";
import { api } from "@/lib/api";
import { GROUP_LIVE_REFRESH_MS } from "@/lib/query-config";
import { queryKeys } from "@/lib/query-keys";
import { GameSessionCard } from "./game-session-card";

export function GameSessionsTab({
  group,
  page,
  onPageChange,
}: {
  group: Group;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const query = useQuery({
    queryKey: queryKeys.gameSessions.list(group.id, page),
    queryFn: () => api.gameSessions.list(group.id, page),
    refetchInterval: GROUP_LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
  });
  const totalPages = Math.max(1, query.data?.meta.totalPages ?? 1);
  useEffect(() => {
    if (query.data && page > totalPages) onPageChange(totalPages);
  }, [query.data, page, totalPages, onPageChange]);
  return (
    <section aria-label="Partidas do grupo" className="space-y-4">
      <DataRefreshStatus
        updatedAt={query.dataUpdatedAt}
        error={Boolean(query.error)}
        fetching={query.isFetching}
        onRefresh={() => void query.refetch()}
      />
      <div>
        <h2 className="text-lg font-semibold">Partidas</h2>
        <p className="text-sm text-muted-foreground">
          Organize os jogadores e acompanhe as partidas em andamento.
        </p>
      </div>
      {query.isLoading && <p role="status">Carregando partidas...</p>}
      {query.error && (
        <div role="alert" className="space-y-2">
          <p>
            {getGroupLoadErrorMessage(query.error, "partidas")}
            {query.data && " Exibindo os dados anteriores."}
          </p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {query.data?.gameSessions.length === 0 && (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
          Nenhuma partida em andamento. Escolha um jogo na votação da aba Fila para começar.
        </p>
      )}
      {query.data?.gameSessions.map((item) => (
        <GameSessionCard key={item.id} item={item} group={group} />
      ))}
      {query.data && totalPages > 1 && (
        <nav aria-label="Paginação de partidas" className="flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Anterior
          </Button>
          <span className="text-sm">
            Página {page} de {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Próxima
          </Button>
        </nav>
      )}
    </section>
  );
}
