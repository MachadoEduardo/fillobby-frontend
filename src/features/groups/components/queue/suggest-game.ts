import type { Game, QueueItem } from "@/lib/api-types";

/** Mesma regra da API para comparar títulos. */
function normalizeTitle(title: string) {
  return title.trim().replace(/\s+/g, " ").normalize("NFKC").toLowerCase();
}

export function gameToCreate(search: string, foundGames: Pick<Game, "title">[]) {
  const title = search.trim();
  const alreadyExists = foundGames.some(
    (game) => normalizeTitle(game.title) === normalizeTitle(title),
  );
  return title && !alreadyExists ? title : null;
}

export function gameSummary({ platforms, maxPlayers }: Pick<Game, "platforms" | "maxPlayers">) {
  const players = maxPlayers && `até ${maxPlayers} ${maxPlayers === 1 ? "jogador" : "jogadores"}`;
  return [platforms.join(", "), players].filter(Boolean).join(" · ");
}

export function queueLabels(items: QueueItem[]) {
  return new Map(
    items.map((item) => [item.game.id, item.status === "VOTING" ? "Em votação" : "Já sugerido"]),
  );
}
