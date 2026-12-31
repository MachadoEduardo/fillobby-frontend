import type { GameSession } from "@/lib/api-types";

/** Evita uma parede de vagas em jogos para dezenas de pessoas. */
const MAX_DRAWN_SLOTS = 8;

export interface Lobby {
  headline: string;
  playerCount: string;
  emptySlots: number;
  full: boolean;
}

export function describeLobby(item: GameSession, viewerId: string | undefined): Lobby {
  const players = item.participantIds.length;
  const { maxPlayers } = item.game;
  const vacancies = maxPlayers === null ? null : Math.max(0, maxPlayers - players);

  return {
    headline: headlineFor(item, viewerId, vacancies),
    playerCount:
      maxPlayers === null
        ? `${players} ${players === 1 ? "jogador" : "jogadores"}`
        : `${players} de ${maxPlayers} ${maxPlayers === 1 ? "jogador" : "jogadores"}`,
    emptySlots:
      vacancies === null ? 1 : Math.min(vacancies, Math.max(1, MAX_DRAWN_SLOTS - players)),
    full: vacancies === 0,
  };
}

export function canJoinLobby(item: GameSession, viewerId: string | undefined) {
  return (
    isLobby(item) &&
    item.selfEnrollmentEnabled &&
    !(viewerId && item.participantIds.includes(viewerId)) &&
    !describeLobby(item, viewerId).full
  );
}

/** Partida que ainda não começou. */
export function isLobby(item: GameSession) {
  return item.status === "DRAFT" || item.status === "READY";
}

export type CelebrationStage = "opened-ready" | "waiting" | "celebrating" | "done";

export function initialCelebration(item: GameSession): CelebrationStage {
  return isEveryoneReady(item) ? "opened-ready" : "waiting";
}

/**
 * Comemora uma única vez, e só se a pessoa viu alguém faltar antes: abrir a tela com todos já
 * prontos não comemora, e desmarcar e confirmar de novo não repete.
 */
export function nextCelebration(stage: CelebrationStage, item: GameSession): CelebrationStage {
  if (isEveryoneReady(item)) return stage === "waiting" ? "celebrating" : stage;
  if (stage === "opened-ready") return "waiting";
  return stage === "celebrating" ? "done" : stage;
}

/** Uma pessoa sozinha ainda não é uma galera pronta. */
function isEveryoneReady(item: GameSession) {
  return (
    isLobby(item) &&
    item.participantIds.length > 1 &&
    item.participantIds.every((id) => item.readyUserIds.includes(id))
  );
}

const PRIORITY = { confirm: 0, join: 1, wait: 2, playing: 3 };

function priorityOf(item: GameSession, viewerId: string | undefined) {
  if (viewerId && item.participantIds.includes(viewerId))
    return item.readyUserIds.includes(viewerId) ? PRIORITY.wait : PRIORITY.confirm;
  return canJoinLobby(item, viewerId) ? PRIORITY.join : PRIORITY.wait;
}

/**
 * Primeiro a partida que espera algo da pessoa; por último a que já está em andamento.
 * `seen` guarda a prioridade de quando a partida apareceu na aba: quem entra ou confirma não vê
 * outra partida, com o mesmo botão, trocar de lugar debaixo do dedo.
 */
export function orderByPendingStep(
  items: GameSession[],
  viewerId: string | undefined,
  seen: Map<string, number>,
) {
  function position(item: GameSession) {
    if (!isLobby(item)) return PRIORITY.playing;
    const priority = seen.get(item.id) ?? priorityOf(item, viewerId);
    seen.set(item.id, priority);
    return priority;
  }

  return items
    .map((item) => ({ item, position: position(item) }))
    .sort((a, b) => a.position - b.position)
    .map(({ item }) => item);
}

function headlineFor(item: GameSession, viewerId: string | undefined, vacancies: number | null) {
  const waiting = item.participantIds.filter((id) => !item.readyUserIds.includes(id));

  if (!item.participantIds.length)
    return item.selfEnrollmentEnabled
      ? "Página em branco. Quem começa?"
      : "Ninguém na partida ainda";
  const others = waiting.filter((id) => id !== viewerId).length;
  if (others < waiting.length)
    return others ? `Falta você e mais ${others}` : "Só falta você confirmar";
  if (waiting.length === 1) return "Falta 1 pessoa confirmar";
  if (waiting.length > 1) return `Faltam ${waiting.length} pessoas confirmarem`;
  if (!item.selfEnrollmentEnabled || vacancies === 0) return "A galera está pronta";
  if (vacancies === null) return "Todos prontos, e ainda dá para entrar";
  return `Todos prontos, e ainda ${vacancies === 1 ? "cabe" : "cabem"} ${vacancies}`;
}
