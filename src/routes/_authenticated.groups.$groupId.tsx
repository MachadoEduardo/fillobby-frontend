import { createFileRoute } from "@tanstack/react-router";
import { GroupDetailPage } from "@/features/groups/group-detail-page";
import type { GroupSearch } from "@/features/groups/group-detail-page";

export const Route = createFileRoute("/_authenticated/groups/$groupId")({
  head: () => ({ meta: [{ title: "Grupo | Fillobby" }] }),
  validateSearch: (search: Record<string, unknown>): GroupSearch => ({
    tab: isGroupTab(search.tab) ? search.tab : undefined,
    from: isDate(search.from) ? search.from : undefined,
    to: isDate(search.to) ? search.to : undefined,
    gameId: typeof search.gameId === "string" && search.gameId ? search.gameId : undefined,
    participantId:
      typeof search.participantId === "string" && search.participantId
        ? search.participantId
        : undefined,
    page: validPage(search.page),
    sessionPage: validPage(search.sessionPage),
  }),
  component: GroupDetailRoute,
});

function isGroupTab(value: unknown): value is NonNullable<GroupSearch["tab"]> {
  return (
    value === "queue" ||
    value === "sessions" ||
    value === "members" ||
    value === "history" ||
    value === "settings"
  );
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function validPage(value: unknown): number | undefined {
  const page = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof page === "number" && Number.isSafeInteger(page) && page > 1 ? page : undefined;
}

function GroupDetailRoute() {
  const { groupId } = Route.useParams();
  const search = Route.useSearch();
  return <GroupDetailPage groupId={groupId} search={search} />;
}
