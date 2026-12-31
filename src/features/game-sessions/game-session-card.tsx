import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmGroupActionDialog } from "@/features/groups/components/confirm-group-action-dialog";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { api } from "@/lib/api";
import type { GameSession, Group } from "@/lib/api-types";
import { useAuth } from "@/lib/auth";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { AlbumPage } from "./album-page";
import { canJoinLobby, describeLobby, initialCelebration, isLobby, nextCelebration } from "./lobby";
import { ParticipantsDialog } from "./participants-dialog";

type Action =
  "joinParticipants" | "leaveParticipants" | "markReady" | "unmarkReady" | "start" | "complete";
export function GameSessionCard({ item, group }: { item: GameSession; group: Group }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [celebration, setCelebration] = useState(() => initialCelebration(item));
  const currentCelebration = nextCelebration(celebration, item);
  if (currentCelebration !== celebration) setCelebration(currentCelebration);
  const admin = group.role === "OWNER" || group.role === "ADMIN";
  const editable = isLobby(item);
  const participating = Boolean(user && item.participantIds.includes(user.id));
  const ready = Boolean(user && item.readyUserIds.includes(user.id));
  const lobby = describeLobby(item, user?.id);
  const canJoin = canJoinLobby(item, user?.id);
  const canStart = admin && item.status === "READY";
  function refresh() {
    return Promise.all(
      [
        queryKeys.gameSessions.root(group.id),
        queryKeys.history.root(group.id),
        queryKeys.queue.list(group.id),
      ].map((queryKey) => client.invalidateQueries({ queryKey })),
    );
  }
  function onError(error: unknown) {
    toast.error(
      getGroupActionErrorMessage(error, "Não foi possível atualizar a partida. Tente novamente."),
    );
    void refresh();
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
  function ownStepFor(): { name: Action; label: string; accessibleName: string } | null {
    const { title } = item.game;
    if (canJoin)
      return {
        name: "joinParticipants",
        label: "Quero jogar",
        accessibleName: `Quero jogar ${title}`,
      };
    if (!editable || !participating) return null;
    return ready
      ? {
          name: "unmarkReady",
          label: "Não estou pronto",
          accessibleName: `Não estou pronto para ${title}`,
        }
      : {
          name: "markReady",
          label: "Estou pronto",
          accessibleName: `Estou pronto para ${title}`,
        };
  }
  const ownStep = ownStepFor();
  const hasPendingStep = Boolean(ownStep) && !ready;

  return (
    <article
      aria-label={`Partida: ${item.game.title}`}
      className={cn(
        "space-y-3 rounded-3xl p-5 text-foreground short:space-y-2 short:px-4 short:py-3 sm:p-6",
        editable ? "album-page bg-signal" : "bg-card",
      )}
    >
      <div>
        <h3 className="text-3xl font-extrabold leading-tight tracking-tight break-words short:text-2xl short:leading-tight">
          {item.game.title}
        </h3>
        <p className="text-sm">
          {lobby.playerCount} · {item.game.platforms.join(", ")}
        </p>
      </div>
      <p role="status" className="text-lg font-bold leading-snug">
        {editable ? lobby.headline : "Em partida"}
        {item.startedAt && (
          <span className="block text-sm font-normal text-muted-foreground">
            Iniciada em{" "}
            {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(
              new Date(item.startedAt),
            )}
          </span>
        )}
      </p>
      {editable && !participating && !canJoin && (
        <p className="text-sm">
          {lobby.full
            ? "Todas as vagas foram preenchidas."
            : "As inscrições estão fechadas. Fale com quem organiza o grupo para entrar."}
        </p>
      )}
      {/*
        O passo da pessoa vem logo após o nome e a situação, para caber sem rolar em tela baixa.
        O mesmo botão conduz entrar e confirmar; aria-disabled mantém o foco durante o envio.
      */}
      {ownStep && (
        <Button
          size={ready ? "default" : "lg"}
          variant={ready ? "outline" : "default"}
          className={cn("aria-disabled:opacity-50", !ready && "w-full sm:w-auto")}
          aria-disabled={busy}
          aria-label={ownStep.accessibleName}
          onClick={() => {
            if (!busy) action.mutate(ownStep.name);
          }}
        >
          {ownStep.label}
        </Button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <AlbumPage
          item={item}
          viewerId={user?.id}
          emptySlots={editable ? lobby.emptySlots : 0}
          celebrating={currentCelebration === "celebrating"}
        />
        {canStart && (
          <Button
            size="lg"
            variant={hasPendingStep ? "outline" : "default"}
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={() => action.mutate("start")}
          >
            Iniciar partida
          </Button>
        )}
        {admin && item.status === "PLAYING" && (
          <Button
            size="lg"
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={() => action.mutate("complete")}
          >
            Concluir partida
          </Button>
        )}
        {editable && participating && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => action.mutate("leaveParticipants")}
          >
            Sair da partida
          </Button>
        )}
      </div>
      {admin && (
        <div
          role="group"
          aria-label="Organizar partida"
          className="flex flex-wrap gap-x-1 border-t border-border/40 pt-3"
        >
          {editable && (
            <>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setDialogOpen(true)}>
                Selecionar participantes
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => enrollment.mutate()}>
                {item.selfEnrollmentEnabled ? "Fechar inscrições" : "Permitir inscrições"}
              </Button>
            </>
          )}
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
        </div>
      )}
      {dialogOpen && (
        <ParticipantsDialog
          group={group}
          item={item}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </article>
  );
}
