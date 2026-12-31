import type { QueueItem, VotingRound } from "@/lib/api-types";

/**
 * Separa o que está na rodada do que é só sugestão. A ordem da rodada é fixa: se a lista
 * reordenasse por votos, os botões mudariam de lugar enquanto a pessoa vota.
 */
export function splitQueue(items: QueueItem[], round: VotingRound | undefined) {
  const order = new Map(round?.candidates.map(({ itemId }, index) => [itemId, index]));
  const position = (item: QueueItem) => order.get(item.id) ?? order.size;
  const isInRound = (item: QueueItem) => item.status === "VOTING" && Boolean(item.votingRoundId);

  return {
    voting: items
      .filter(isInRound)
      .sort((a, b) => position(a) - position(b) || a.createdAt.localeCompare(b.createdAt)),
    suggestions: items.filter((item) => !isInRound(item)),
  };
}

export function leadersOf(items: QueueItem[]) {
  const mostVotes = Math.max(0, ...items.map((item) => item.voteCount));
  return mostVotes ? items.filter((item) => item.voteCount === mostVotes).map(({ id }) => id) : [];
}
