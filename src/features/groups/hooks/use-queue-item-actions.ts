import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { api, ApiError } from "@/lib/api";
import type { QueueItem } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";

export function useQueueItemActions(groupId: string, item: QueueItem) {
  const queryClient = useQueryClient();

  function invalidateRelatedQueries() {
    return Promise.all(
      [
        queryKeys.queue.list(groupId),
        queryKeys.history.root(groupId),
        queryKeys.votes.list(groupId, item.id),
        queryKeys.votingRounds.list(groupId),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  }

  // Devolver a promessa mantém o voto pendente até a lista chegar, e a tela não pisca.
  // Voto recusado não espera a lista: a tela volta na hora ao que está gravado.
  const changeVote = useMutation({
    mutationFn: async (vote: boolean) => {
      await (vote ? api.votes.create(groupId, item.id) : api.votes.removeOwn(groupId, item.id));
    },
    onError: (error) => {
      const alreadyApplied =
        error instanceof ApiError && ["VOTE_ALREADY_EXISTS", "VOTE_NOT_FOUND"].includes(error.code);
      if (alreadyApplied) return invalidateRelatedQueries();
      toast.error(getQueueActionError(error));
      void invalidateRelatedQueries();
    },
    onSuccess: invalidateRelatedQueries,
  });
  const voted = changeVote.isPending ? changeVote.variables : item.viewerHasVoted;
  const unsavedVote = Number(voted) - Number(item.viewerHasVoted);

  const cancel = useMutation({
    mutationFn: () => api.queue.cancel(groupId, item.id),
    onSuccess: () => {
      toast.success("Item cancelado.");
      void invalidateRelatedQueries();
    },
    onError: (error) => toast.error(getQueueActionError(error)),
  });

  return {
    voted,
    voteCount: item.voteCount + unsavedVote,
    votePending: changeVote.isPending,
    toggleVote: () => changeVote.mutate(!voted),
    cancel,
  };
}

function getQueueActionError(error: unknown) {
  return getGroupActionErrorMessage(
    error,
    "Não foi possível atualizar a fila agora. Tente novamente em alguns instantes.",
  );
}
