import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmGroupActionDialog } from "@/features/groups/components/confirm-group-action-dialog";
import { QueueParticipants } from "@/features/groups/components/people-roster";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { api } from "@/lib/api";
import type { GameSession, GameSessionStatus, Group } from "@/lib/api-types";
import { useAuth } from "@/lib/auth";
import { queryKeys } from "@/lib/query-keys";
import { ParticipantsDialog } from "./participants-dialog";

const labels: Record<GameSessionStatus, string> = {
  DRAFT: "Aguardando jogadores",
  READY: "Pronto",
  PLAYING: "Em partida",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
};
type Action =
  "joinParticipants" | "leaveParticipants" | "markReady" | "unmarkReady" | "start" | "complete";
export function GameSessionCard({ item, group }: { item: GameSession; group: Group }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const admin = group.role === "OWNER" || group.role === "ADMIN";
  const editable = item.status === "DRAFT" || item.status === "READY";
  const participating = Boolean(user && item.participantIds.includes(user.id));
  const ready = Boolean(user && item.readyUserIds.includes(user.id));
  const full = item.game.maxPlayers !== null && item.participantIds.length >= item.game.maxPlayers;
  function refresh() {
    for (const key of [
      queryKeys.gameSessions.root(group.id),
      queryKeys.history.root(group.id),
      queryKeys.queue.list(group.id),
    ])
      void client.invalidateQueries({ queryKey: key });
  }
  function onError(error: unknown) {
    toast.error(
      getGroupActionErrorMessage(error, "Não foi possível atualizar a partida. Tente novamente."),
    );
    refresh();
  }
  const action = useMutation({
    mutationFn: (name: Action) => api.gameSessions[name](group.id, item.id),
    onSuccess: refresh,
    onError,
  });
  const enrollment = useMutation({
    mutationFn: () =>
      api.gameSessions.setSelfEnrollment(group.id, item.id, !item.selfEnrollmentEnabled),
    onSuccess: refresh,
    onError,
  });
  const cancel = useMutation({
    mutationFn: () => api.gameSessions.cancel(group.id, item.id),
    onSuccess: refresh,
    onError,
  });
  const busy = action.isPending || enrollment.isPending || cancel.isPending;
  return (
    <Card role="article" aria-label={`Partida: ${item.game.title}`}>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="text-lg font-bold">{item.game.title}</h3>
          <Badge variant="secondary">{labels[item.status]}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {item.game.platforms.map((platform) => (
            <Badge key={platform} variant="outline">
              {platform}
            </Badge>
          ))}
          <Badge variant="outline">
            {item.participantIds.length}
            {item.game.maxPlayers ? `/${item.game.maxPlayers}` : ""} jogadores
          </Badge>
          {editable && item.selfEnrollmentEnabled && (
            <Badge variant="secondary">Inscrições abertas</Badge>
          )}
        </div>
        {editable && (
          <p className="text-sm text-muted-foreground">
            {item.participantIds.length
              ? `${item.readyUserIds.length}/${item.participantIds.length} prontos`
              : item.selfEnrollmentEnabled
                ? "Entre para participar e confirme sua prontidão."
                : "Selecione os participantes ou abra as inscrições."}
          </p>
        )}
        {item.startedAt && (
          <p className="text-sm text-muted-foreground">
            Iniciada em{" "}
            {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(
              new Date(item.startedAt),
            )}
          </p>
        )}
        {item.participants.length > 0 && (
          <QueueParticipants participants={item.participants} readyUserIds={item.readyUserIds} />
        )}
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {editable && !participating && item.selfEnrollmentEnabled && (
            <Button
              size="sm"
              disabled={busy || full}
              onClick={() => action.mutate("joinParticipants")}
            >
              {full ? "Sem vagas" : "Quero jogar"}
            </Button>
          )}
          {editable && participating && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => action.mutate("leaveParticipants")}
              >
                Sair da partida
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => action.mutate(ready ? "unmarkReady" : "markReady")}
              >
                {ready ? "Não estou pronto" : "Estou pronto"}
              </Button>
            </>
          )}
          {admin && editable && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setDialogOpen(true)}
              >
                Selecionar participantes
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => enrollment.mutate()}
              >
                {item.selfEnrollmentEnabled ? "Fechar inscrições" : "Permitir inscrições"}
              </Button>
            </>
          )}
          {admin && item.status === "READY" && (
            <Button size="sm" disabled={busy} onClick={() => action.mutate("start")}>
              Iniciar partida
            </Button>
          )}
          {admin && item.status === "PLAYING" && (
            <Button size="sm" disabled={busy} onClick={() => action.mutate("complete")}>
              Concluir partida
            </Button>
          )}
          {admin && (editable || item.status === "PLAYING") && (
            <ConfirmGroupActionDialog
              trigger={
                <Button size="sm" variant="ghost" disabled={busy}>
                  Cancelar partida
                </Button>
              }
              title={`Cancelar ${item.game.title}?`}
              description="A partida será encerrada sem entrar no histórico de partidas concluídas."
              confirmLabel="Cancelar partida"
              pendingLabel="Cancelando..."
              pending={cancel.isPending}
              confirmVariant="destructive"
              onConfirm={() => cancel.mutateAsync()}
            />
          )}
        </div>
      </CardContent>
      {dialogOpen && (
        <ParticipantsDialog
          group={group}
          item={item}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </Card>
  );
}
