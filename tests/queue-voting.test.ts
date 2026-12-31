import { describe, expect, it } from "vitest";
import type { QueueItem, VotingRound } from "../src/lib/api-types";
import { leadersOf, splitQueue } from "../src/features/groups/components/queue/queue-voting";

function item(id: string, voteCount = 0, votingRoundId: string | null = "round") {
  const status = votingRoundId ? "VOTING" : "SUGGESTED";
  return { id, voteCount, votingRoundId, status, createdAt: id } as unknown as QueueItem;
}
function round(...itemIds: string[]) {
  return { candidates: itemIds.map((itemId) => ({ itemId })) } as unknown as VotingRound;
}
const ids = (items: QueueItem[]) => items.map(({ id }) => id);

describe("lista única de votação", () => {
  it("mostra cada jogo uma vez, em votação ou como sugestão", () => {
    const result = splitQueue([item("a"), item("b", 0, null), item("c")], round("a", "c"));

    expect(ids(result.voting)).toEqual(["a", "c"]);
    expect(ids(result.suggestions)).toEqual(["b"]);
  });

  it("mantém a ordem da rodada quando os votos mudam", () => {
    const byVotes = [item("c", 5), item("a", 2), item("b", 0)];

    expect(ids(splitQueue(byVotes, round("a", "b", "c")).voting)).toEqual(["a", "b", "c"]);
  });

  it("continua permitindo votar se a rodada não carregar", () => {
    expect(ids(splitQueue([item("b", 3), item("a")], undefined).voting)).toEqual(["a", "b"]);
  });

  it("deixa votações antigas, sem rodada, entre as sugestões", () => {
    const legacy = { ...item("x", 1, null), status: "VOTING" } as QueueItem;

    expect(ids(splitQueue([legacy], undefined).suggestions)).toEqual(["x"]);
  });

  it("aponta quem está na frente só quando há votos", () => {
    expect(leadersOf([item("a"), item("b")])).toEqual([]);
    expect(leadersOf([item("a", 2), item("b", 1)])).toEqual(["a"]);
    expect(leadersOf([item("a", 2), item("b", 2), item("c", 1)])).toEqual(["a", "b"]);
  });
});
