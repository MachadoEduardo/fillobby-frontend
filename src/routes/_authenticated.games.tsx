import { createFileRoute } from "@tanstack/react-router";
import { GamesPage } from "@/features/games/games-page";
import { PLATFORMS } from "@/lib/api-types";
import type { Platform } from "@/lib/api-types";

type GamesSearch = { q?: string; platform?: Platform; page?: number };

export const Route = createFileRoute("/_authenticated/games")({
  head: () => ({ meta: [{ title: "Jogos | Fillobby" }] }),
  validateSearch: (search: Record<string, unknown>): GamesSearch => ({
    q: typeof search.q === "string" && search.q.trim() ? search.q.trim() : undefined,
    platform:
      typeof search.platform === "string" && PLATFORMS.some((item) => item === search.platform)
        ? (search.platform as (typeof PLATFORMS)[number])
        : undefined,
    page: validPage(search.page),
  }),
  component: GamesPage,
});

function validPage(value: unknown): number | undefined {
  const page = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof page === "number" && Number.isSafeInteger(page) && page > 1 ? page : undefined;
}
