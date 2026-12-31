import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DataRefreshStatus } from "@/components/data-refresh-status";
import { StickerSays } from "@/components/sticker-says";
import { getGroupLoadErrorMessage } from "@/features/groups/group-errors";
import type { Group } from "@/lib/api-types";
import { api } from "@/lib/api";
import { GROUP_LIVE_REFRESH_MS } from "@/lib/query-config";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/lib/auth";
import { GameSessionCard } from "./game-session-card";
import { orderByPendingStep } from "./lobby";

export function GameSessionsTab({
  group,
  page,
  onPageChange,
  onOpenQueue,
}: {
  group: Group;
  page: number;
  onPageChange: (page: number) => void;
  onOpenQueue: () => void;
}) {
  const { user } = useAuth();
  const canManageGroup = group.role === "OWNER" || group.role === "ADMIN";
  const seenPriorities = useRef(new Map<string, number>());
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
      <h2 className="sr-only">Partidas</h2>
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
        <div className="space-y-4 short:space-y-2">
          <StickerSays sleeping>
            <h3 className="text-lg font-bold">Zzz... nada marcado</h3>
            <p>
              {canManageGroup
                ? "Abra uma votação na Fila. O jogo que vencer vira partida aqui."
                : "Sugira e vote na Fila. O jogo que vencer vira partida aqui."}
            </p>
          </StickerSays>
          <Button size="lg" className="w-full sm:w-auto" onClick={onOpenQueue}>
            Ir para a Fila
          </Button>
        </div>
      )}
      {orderByPendingStep(query.data?.gameSessions ?? [], user?.id, seenPriorities.current).map(
        (item) => (
          <GameSessionCard key={item.id} item={item} group={group} />
        ),
      )}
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
      <DataRefreshStatus
        updatedAt={query.dataUpdatedAt}
        error={false}
        fetching={query.isFetching}
        onRefresh={() => void query.refetch()}
      />
    </section>
  );
}
