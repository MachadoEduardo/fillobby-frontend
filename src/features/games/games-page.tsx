import { useDeferredValue } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { GamesCatalog } from "@/features/games/components/games-catalog";
import { GamesFilters } from "@/features/games/components/games-filters";
import { GamesPageHeader } from "@/features/games/components/games-page-header";
import { gamesListQuery } from "@/features/games/queries";
import type { GamesPlatformFilter } from "@/features/games/types";

export function GamesPage() {
  const routeSearch = useSearch({ from: "/_authenticated/games" });
  const navigate = useNavigate();
  const search = routeSearch.q ?? "";
  const platform: GamesPlatformFilter = routeSearch.platform ?? "ALL";
  const page = routeSearch.page ?? 1;
  const deferredSearch = useDeferredValue(search.trim());
  const gamesQuery = useQuery(gamesListQuery({ search: deferredSearch, platform, page }));
  const hasActiveFilters = Boolean(search.trim()) || platform !== "ALL";

  function clearFilters() {
    void navigate({ to: "/games", search: { q: undefined, platform: undefined, page: undefined } });
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <GamesPageHeader />
      <GamesFilters
        search={search}
        platform={platform}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={(value) => {
          void navigate({
            to: "/games",
            search: { ...routeSearch, q: value || undefined, page: undefined },
            replace: true,
          });
        }}
        onPlatformChange={(value) => {
          void navigate({
            to: "/games",
            search: {
              ...routeSearch,
              platform: value === "ALL" ? undefined : value,
              page: undefined,
            },
          });
        }}
        onClear={clearFilters}
      />
      <GamesCatalog
        query={gamesQuery}
        page={page}
        hasActiveFilters={hasActiveFilters}
        onPageChange={(nextPage) => {
          void navigate({
            to: "/games",
            search: { ...routeSearch, page: nextPage === 1 ? undefined : nextPage },
          });
        }}
        onClearFilters={clearFilters}
      />
    </div>
  );
}
