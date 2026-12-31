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

export function queueLabels(items: QueueItem[]) {
  return new Map(
    items.map((item) => [item.game.id, item.status === "VOTING" ? "Em votação" : "Já sugerido"]),
  );
}
