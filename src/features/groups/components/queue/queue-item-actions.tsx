import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmGroupActionDialog } from "@/features/groups/components/confirm-group-action-dialog";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { useQueueItemActions } from "@/features/groups/hooks/use-queue-item-actions";
import { api } from "@/lib/api";
import type { Group, QueueItem } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";
import { VoteButton } from "./vote-button";

export function QueueItemActions({ group, item }: { group: Group; item: QueueItem }) {
  const actions = useQueueItemActions(group.id, item);
  const navigate = useNavigate();
  const client = useQueryClient();
  const admin = group.role === "OWNER" || group.role === "ADMIN";
  const prepare = useMutation({
    mutationFn: () => api.gameSessions.create(group.id, item.id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.queue.list(group.id) });
      void client.invalidateQueries({ queryKey: queryKeys.gameSessions.root(group.id) });
      void navigate({
        to: "/groups/$groupId",
        params: { groupId: group.id },
        search: { tab: "sessions" },
      });
    },
    onError: (error) =>
      toast.error(
        getGroupActionErrorMessage(error, "Não foi possível preparar a partida. Tente novamente."),
      ),
  });
  return (
    <div className="flex flex-wrap gap-2 empty:hidden">
      {item.status === "VOTING" && (
        <VoteButton
          gameTitle={item.game.title}
          voted={actions.voted}
          pending={actions.votePending}
          onToggle={actions.toggleVote}
        />
      )}
      {admin && item.status === "VOTING" && (
        <Button size="sm" disabled={prepare.isPending} onClick={() => prepare.mutate()}>
          Preparar partida
        </Button>
      )}
      {admin && (
        <ConfirmGroupActionDialog
          trigger={
            <Button size="sm" variant="ghost">
              Retirar
            </Button>
          }
          title={`Retirar ${item.game.title}?`}
          description="A sugestão sairá da fila."
          confirmLabel="Retirar sugestão"
          pendingLabel="Retirando..."
          pending={actions.cancel.isPending}
          confirmVariant="destructive"
          onConfirm={() => actions.cancel.mutateAsync()}
        />
      )}
    </div>
  );
}
