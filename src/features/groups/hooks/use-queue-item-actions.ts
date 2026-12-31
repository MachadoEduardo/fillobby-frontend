import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getGroupActionErrorMessage } from "@/features/groups/group-errors";
import { api, ApiError } from "@/lib/api";
import type { QueueItem } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";

export function useQueueItemActions(groupId: string, item: QueueItem) {
  const queryClient = useQueryClient();

  function invalidateRelatedQueries() {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.queue.list(groupId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.history.root(groupId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.votes.list(groupId, item.id),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.votingRounds.list(groupId),
    });
  }

  const vote = useMutation({
    mutationFn: () => api.votes.create(groupId, item.id),
    onSuccess: () => {
      invalidateRelatedQueries();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "VOTE_ALREADY_EXISTS") {
        invalidateRelatedQueries();
        return;
      }
      toast.error(getQueueActionError(error));
    },
  });

  const removeVote = useMutation({
    mutationFn: () => api.votes.removeOwn(groupId, item.id),
    onSuccess: () => {
      invalidateRelatedQueries();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "VOTE_NOT_FOUND") {
        invalidateRelatedQueries();
        return;
      }
      toast.error(getQueueActionError(error));
    },
  });

  const cancel = useMutation({
    mutationFn: () => api.queue.cancel(groupId, item.id),
    onSuccess: () => {
      toast.success("Item cancelado.");
      invalidateRelatedQueries();
    },
    onError: (error) => toast.error(getQueueActionError(error)),
  });

  return {
    hasVoted: item.viewerHasVoted,
    vote,
    removeVote,
    cancel,
  };
}

function getQueueActionError(error: unknown) {
  return getGroupActionErrorMessage(
    error,
    "Não foi possível atualizar a fila agora. Tente novamente em alguns instantes.",
  );
}
