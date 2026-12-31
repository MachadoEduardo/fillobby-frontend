import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmGroupActionDialog } from "@/features/groups/components/confirm-group-action-dialog";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { api } from "@/lib/api";
import type { VotingRound } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";

function actionError(error: unknown) {
  return getGroupActionErrorMessage(
    error,
    "Não foi possível atualizar a votação. Tente novamente.",
  );
}

export function FinishedRounds({ rounds }: { rounds: VotingRound[] }) {
  if (!rounds[0]) return null;

  return (
    <div className="rounded-3xl bg-card p-5 text-sm">
      <h2 className="text-lg font-bold">Última votação</h2>
      <RoundResult round={rounds[0]} />
      {rounds.length > 1 && (
        <details className="mt-3 border-t pt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">
            Ver resultados anteriores
          </summary>
          <div className="mt-3 space-y-3">
            {rounds.slice(1).map((round) => (
              <RoundResult key={round.id} round={round} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function StartRoundDialog({ groupId, onChange }: { groupId: string; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const suggestions = useQuery({
    queryKey: [...queryKeys.queue.list(groupId), "suggestions"],
    queryFn: () => api.queue.list(groupId, { status: "SUGGESTED", limit: 100 }),
    enabled: open,
  });
  const start = useMutation({
    mutationFn: () => api.votingRounds.start(groupId, selected),
    onSuccess: () => {
      setOpen(false);
      setSelected([]);
      onChange();
      toast.success("Votação iniciada.");
    },
    onError: (error) => toast.error(actionError(error)),
  });

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Iniciar votação</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Escolher jogos da votação</DialogTitle>
          <DialogDescription>
            Selecione até 20 sugestões. Cada membro pode aprovar mais de um jogo.
          </DialogDescription>
        </DialogHeader>
        {suggestions.isLoading && (
          <p className="text-sm text-muted-foreground">Carregando sugestões...</p>
        )}
        {suggestions.error && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar as sugestões. Feche e tente novamente.
          </p>
        )}
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {suggestions.data?.queueItems.map((item) => (
            <label
              key={item.id}
              htmlFor={`round-candidate-${item.id}`}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm"
            >
              <Checkbox
                id={`round-candidate-${item.id}`}
                checked={selected.includes(item.id)}
                disabled={!selected.includes(item.id) && selected.length >= 20}
                onCheckedChange={() => toggle(item.id)}
              />
              <span>{item.game.title}</span>
            </label>
          ))}
        </div>
        {suggestions.data?.queueItems.length === 0 && (
          <p className="text-sm text-muted-foreground">Ainda não há sugestões disponíveis.</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Voltar
          </Button>
          <Button
            disabled={selected.length === 0 || start.isPending}
            onClick={() => start.mutate()}
          >
            {start.isPending
              ? "Iniciando..."
              : `Iniciar com ${selected.length} jogo${selected.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RoundControls({
  groupId,
  round,
  onChange,
}: {
  groupId: string;
  round: VotingRound;
  onChange: () => void;
}) {
  const [closeOpen, setCloseOpen] = useState(false);
  const navigate = useNavigate();
  const [chosen, setChosen] = useState("");
  const maxVotes = Math.max(...round.candidates.map((candidate) => candidate.voteCount));
  const leaders = round.candidates.filter((candidate) => candidate.voteCount === maxVotes);
  const tied = maxVotes > 0 && leaders.length > 1;
  const close = useMutation({
    mutationFn: () => api.votingRounds.close(groupId, round.id, tied ? chosen : undefined),
    onSuccess: () => {
      setCloseOpen(false);
      setChosen("");
      onChange();
      toast.success("Resultado da votação registrado.");
      void navigate({
        to: "/groups/$groupId",
        params: { groupId },
        search: (previous) => ({ ...previous, tab: "sessions", sessionPage: undefined }),
      });
    },
    onError: (error) => toast.error(actionError(error)),
  });
  const cancel = useMutation({
    mutationFn: () => api.votingRounds.cancel(groupId, round.id),
    onSuccess: () => {
      onChange();
      toast.success("Rodada cancelada; sugestões disponíveis novamente.");
    },
    onError: (error) => toast.error(actionError(error)),
  });

  return (
    <div className="flex flex-wrap gap-2">
      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogTrigger asChild>
          <Button size="sm" disabled={maxVotes === 0}>
            Encerrar votação
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Encerrar votação?</DialogTitle>
            <DialogDescription>
              O vencedor vira uma partida com inscrição aberta para o grupo. Os demais jogos voltam
              às sugestões, com os votos zerados.
            </DialogDescription>
          </DialogHeader>
          {tied ? (
            <div className="space-y-2 text-sm">
              <p>Houve empate. Escolha um dos jogos mais votados:</p>
              {leaders.map((candidate) => (
                <label
                  key={candidate.itemId}
                  className="flex min-h-11 items-center gap-2 rounded-2xl border p-3"
                >
                  <input
                    type="radio"
                    name="round-winner"
                    value={candidate.itemId}
                    checked={chosen === candidate.itemId}
                    onChange={() => setChosen(candidate.itemId)}
                  />
                  {candidate.gameTitle}
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm">Mais votado: {leaders[0]?.gameTitle}</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseOpen(false)}>
              Voltar
            </Button>
            <Button disabled={close.isPending || (tied && !chosen)} onClick={() => close.mutate()}>
              {close.isPending ? "Encerrando..." : "Confirmar resultado"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmGroupActionDialog
        trigger={
          <Button size="sm" variant="outline">
            Cancelar rodada
          </Button>
        }
        title="Cancelar votação?"
        description="Os jogos voltarão às sugestões e os votos desta rodada serão removidos."
        confirmLabel="Cancelar votação"
        pendingLabel="Cancelando..."
        pending={cancel.isPending}
        confirmVariant="destructive"
        onConfirm={() => cancel.mutateAsync()}
      />
      {maxVotes === 0 && (
        <p className="w-full text-sm">Sem votos, cancele a rodada para liberar as sugestões.</p>
      )}
    </div>
  );
}

function RoundResult({ round }: { round: VotingRound }) {
  if (round.status === "CANCELLED")
    return (
      <p className="mt-2 text-muted-foreground">
        Rodada cancelada por {round.closedBy?.name ?? "um administrador"}.
      </p>
    );
  const winner = round.candidates.find((candidate) => candidate.itemId === round.winnerItemId);
  return (
    <div className="mt-2">
      <p className="font-medium">
        Vencedor: {winner?.gameTitle} ({winner?.voteCount} voto{winner?.voteCount === 1 ? "" : "s"})
      </p>
      <p className="text-muted-foreground">
        Resultado registrado por {round.closedBy?.name ?? "um administrador"}.
      </p>
      <ul className="mt-2 text-muted-foreground">
        {round.candidates.map((candidate) => (
          <li key={candidate.itemId}>
            {candidate.gameTitle}: {candidate.voteCount}
          </li>
        ))}
      </ul>
    </div>
  );
}
