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

function headlineFor(item: GameSession, viewerId: string | undefined, vacancies: number | null) {
  const waiting = item.participantIds.filter((id) => !item.readyUserIds.includes(id));

  if (!item.participantIds.length)
    return item.selfEnrollmentEnabled
      ? "Página em branco. Quem começa?"
      : "Ninguém na partida ainda";
  if (waiting.length === 1)
    return waiting[0] === viewerId ? "Só falta você confirmar" : "Falta 1 pessoa confirmar";
  if (waiting.length > 1) return `Faltam ${waiting.length} pessoas confirmarem`;
  if (!item.selfEnrollmentEnabled || vacancies === 0) return "A galera está pronta";
  if (vacancies === null) return "Todos prontos, e ainda dá para entrar";
  return `Todos prontos, e ainda ${vacancies === 1 ? "cabe" : "cabem"} ${vacancies}`;
}
