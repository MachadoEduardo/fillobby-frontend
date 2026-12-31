import { describe, expect, it } from "vitest";
import type { GameSession } from "../src/lib/api-types";
import {
  describeLobby,
  initialCelebration,
  nextCelebration,
  orderByPendingStep,
} from "../src/features/game-sessions/lobby";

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

  it("inclui a pessoa na conta quando ela também falta", () => {
    expect(lobby({ players: ["me", "a"] }).headline).toBe("Falta você e mais 1");
    expect(lobby({ players: ["a", "me", "b", "c"], ready: ["c"] }).headline).toBe(
      "Falta você e mais 2",
    );
    expect(lobby({ players: ["a", "b"] }).headline).toBe("Faltam 2 pessoas confirmarem");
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

describe("momento todos prontos", () => {
  function session(players: string[], ready: string[], status = "DRAFT") {
    return { status, participantIds: players, readyUserIds: ready } as unknown as GameSession;
  }
  const waiting = session(["a", "b"], ["a"]);
  const everyone = session(["a", "b"], ["a", "b"], "READY");

  /** Estado a cada atualização da partida enquanto a tela está aberta. */
  function watch(first: GameSession, ...updates: GameSession[]) {
    let stage = initialCelebration(first);
    return updates.map((item) => (stage = nextCelebration(stage, item)));
  }

  it("comemora quando a última pessoa confirma e não repete na mesma tela", () => {
    expect(watch(waiting, everyone, everyone, waiting, everyone)).toEqual([
      "celebrating",
      "celebrating",
      "done",
      "done",
    ]);
  });

  it("não comemora ao abrir com todos prontos, só se alguém faltar e confirmar depois", () => {
    expect(watch(everyone, everyone)).toEqual(["opened-ready"]);
    expect(watch(everyone, waiting, everyone)).toEqual(["waiting", "celebrating"]);
  });

  it("não comemora com uma pessoa só nem quando a partida começa", () => {
    expect(watch(session(["a"], []), session(["a"], ["a"], "READY"))).toEqual(["waiting"]);
    expect(watch(waiting, session(["a", "b"], ["a", "b"], "PLAYING"))).toEqual(["waiting"]);
  });
});

describe("ordem das partidas", () => {
  function session(id: string, overrides: Partial<GameSession> = {}) {
    return {
      id,
      status: "DRAFT",
      participantIds: [],
      readyUserIds: [],
      selfEnrollmentEnabled: true,
      game: { maxPlayers: 4 },
      ...overrides,
    } as unknown as GameSession;
  }
  const playing = session("em-partida", { status: "PLAYING", participantIds: ["me"] });
  const confirmed = session("confirmei", { participantIds: ["me", "a"], readyUserIds: ["me"] });
  const closed = session("fechada", { selfEnrollmentEnabled: false });
  const joinable = session("posso-entrar");
  const waiting = session("falta-eu", { participantIds: ["me"] });

  function order(items: GameSession[], seen = new Map<string, number>()) {
    return orderByPendingStep(items, "me", seen).map((item) => item.id);
  }

  it("começa pela ação que falta à pessoa e deixa a partida em andamento por último", () => {
    expect(order([playing, confirmed, joinable, waiting])).toEqual([
      "falta-eu",
      "posso-entrar",
      "confirmei",
      "em-partida",
    ]);
  });

  it("não puxa para cima uma partida fechada ou lotada", () => {
    const full = session("lotada", { participantIds: ["a", "b", "c", "d"] });
    expect(order([closed, full, joinable])).toEqual(["posso-entrar", "fechada", "lotada"]);
  });

  it("mantém a ordem recebida entre partidas com a mesma prioridade", () => {
    const another = session("falta-eu-2", { participantIds: ["me"] });
    expect(order([another, waiting])).toEqual(["falta-eu-2", "falta-eu"]);
  });

  it("não troca as partidas de lugar sob o dedo de quem acabou de entrar ou confirmar", () => {
    const seen = new Map<string, number>();
    const another = session("falta-eu-2", { participantIds: ["me"] });
    order([waiting, another], seen);
    const justConfirmed = session("falta-eu", { participantIds: ["me"], readyUserIds: ["me"] });
    expect(order([justConfirmed, another], seen)).toEqual(["falta-eu", "falta-eu-2"]);
    const joined = session("posso-entrar", { participantIds: ["me"] });
    const otherJoinable = session("outra-aberta");
    const seenOpen = new Map<string, number>();
    order([otherJoinable, joinable], seenOpen);
    expect(order([otherJoinable, joined], seenOpen)).toEqual(["outra-aberta", "posso-entrar"]);
    const started = session("falta-eu", { status: "PLAYING", participantIds: ["me"] });
    expect(order([started, another], seen)).toEqual(["falta-eu-2", "falta-eu"]);
  });
});
