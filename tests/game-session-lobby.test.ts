import { describe, expect, it } from "vitest";
import type { GameSession } from "../src/lib/api-types";
import { describeLobby } from "../src/features/game-sessions/lobby";

function lobby({
  players = [],
  ready = [],
  maxPlayers = 4,
  open = true,
  viewer = "me",
}: {
  players?: string[];
  ready?: string[];
  maxPlayers?: number | null;
  open?: boolean;
  viewer?: string;
}) {
  const item = {
    participantIds: players,
    readyUserIds: ready,
    selfEnrollmentEnabled: open,
    game: { maxPlayers },
  } as unknown as GameSession;
  return describeLobby(item, viewer);
}

describe("lobby da partida", () => {
  it("convida quando ninguém entrou", () => {
    expect(lobby({})).toEqual({
      headline: "Página em branco. Quem começa?",
      playerCount: "0 de 4 jogadores",
      emptySlots: 4,
      full: false,
    });
    expect(lobby({ open: false }).headline).toBe("Ninguém na partida ainda");
  });

  it("diz quem falta confirmar", () => {
    expect(lobby({ players: ["me", "a"], ready: ["a"] }).headline).toBe("Só falta você confirmar");
    expect(lobby({ players: ["me", "a"], ready: ["me"] }).headline).toBe(
      "Falta 1 pessoa confirmar",
    );
    expect(lobby({ players: ["me", "a", "b"], ready: ["me"] }).headline).toBe(
      "Faltam 2 pessoas confirmarem",
    );
  });

  it("separa todos prontos de página completa", () => {
    const players = ["me", "a", "b"];
    expect(lobby({ players, ready: players }).headline).toBe("Todos prontos, e ainda cabe 1");
    expect(lobby({ players, ready: players, maxPlayers: 5 }).headline).toBe(
      "Todos prontos, e ainda cabem 2",
    );
    expect(lobby({ players, ready: players, maxPlayers: 3 })).toMatchObject({
      headline: "A galera está pronta",
      emptySlots: 0,
      full: true,
    });
    expect(lobby({ players, ready: players, open: false }).headline).toBe("A galera está pronta");
    expect(lobby({ players, ready: players, maxPlayers: null }).headline).toBe(
      "Todos prontos, e ainda dá para entrar",
    );
  });

  it("limita as vagas desenhadas em jogos grandes ou sem limite", () => {
    expect(lobby({ maxPlayers: 64 }).emptySlots).toBe(8);
    expect(lobby({ players: Array(10).fill("a"), maxPlayers: 64 }).emptySlots).toBe(1);
    expect(lobby({ players: ["me"], maxPlayers: null })).toMatchObject({
      playerCount: "1 jogador",
      emptySlots: 1,
      full: false,
    });
  });

  it("não quebra se o limite do jogo for menor que o número de participantes", () => {
    expect(lobby({ players: ["me", "a", "b"], maxPlayers: 2 })).toMatchObject({
      emptySlots: 0,
      full: true,
    });
  });
});
