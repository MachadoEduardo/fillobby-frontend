import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GroupDetailTabs } from "@/features/groups/components/group-detail-tabs";
import { GroupHeader } from "@/features/groups/components/group-header";
import { groupDetailQuery } from "@/features/groups/queries";
import { ApiError } from "@/lib/api";

export type GroupSearch = {
  tab?: "queue" | "sessions" | "members" | "history" | "settings";
  sessionPage?: number;
  from?: string;
  to?: string;
  gameId?: string;
  participantId?: string;
  page?: number;
};

export function GroupDetailPage({ groupId, search }: { groupId: string; search: GroupSearch }) {
  const navigate = useNavigate();
  const groupQuery = useQuery(groupDetailQuery(groupId));

  function updateSearch(patch: Partial<GroupSearch>, replace = false) {
    void navigate({
      to: "/groups/$groupId",
      params: { groupId },
      search: { ...search, ...patch },
      replace,
    });
  }

  if (groupQuery.isLoading) {
    return <GroupDetailSkeleton />;
  }

  const accessLost =
    groupQuery.error instanceof ApiError &&
    (groupQuery.error.status === 403 || groupQuery.error.status === 404);

  if (groupQuery.error && (!groupQuery.data || accessLost)) {
    return (
      <GroupDetailError
        error={groupQuery.error}
        retrying={groupQuery.isFetching}
        onRetry={() => void groupQuery.refetch()}
      />
    );
  }

  if (!groupQuery.data) return null;

  return (
    <div className="space-y-2 md:space-y-8">
      {groupQuery.error && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground"
        >
          <span>Não foi possível atualizar o grupo; exibindo dados anteriores.</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => void groupQuery.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      <GroupHeader group={groupQuery.data} />
      <GroupDetailTabs group={groupQuery.data} search={search} onSearchChange={updateSearch} />
    </div>
  );
}

function GroupDetailError({
  error,
  retrying,
  onRetry,
}: {
  error: Error;
  retrying: boolean;
  onRetry: () => void;
}) {
  const groupUnavailable =
    error instanceof ApiError && (error.status === 403 || error.status === 404);

  return (
    <div className="rounded-xl border bg-card/70 px-6 py-12 text-center">
      <CircleAlert className="mx-auto h-6 w-6 text-destructive" />
      <h1 className="mt-3 text-lg font-semibold">
        {groupUnavailable ? "Este grupo não está disponível" : "Não foi possível abrir o grupo"}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {groupUnavailable
          ? "Ele pode ter sido encerrado ou você pode não ter mais acesso. Confira seus outros grupos."
          : "Verifique sua conexão e tente novamente. Se o problema continuar, volte para a lista de grupos."}
      </p>
      <div className="mt-5 flex flex-col-reverse justify-center gap-2 sm:flex-row">
        <Button asChild variant="ghost">
          <Link to="/groups">
            <ArrowLeft /> Voltar para grupos
          </Link>
        </Button>
        {!groupUnavailable && (
          <Button type="button" variant="outline" disabled={retrying} onClick={onRetry}>
            {retrying && <LoaderCircle className="animate-spin" aria-hidden />}
            {retrying ? "Tentando novamente..." : "Tentar novamente"}
          </Button>
        )}
      </div>
    </div>
  );
}

function GroupDetailSkeleton() {
  return (
    <div aria-label="Carregando informações do grupo" aria-busy="true">
      <div className="rounded-xl border bg-card/70 p-3 sm:px-7 sm:py-8">
        <div className="flex items-start gap-4">
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-3 pt-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-2/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        </div>
      </div>
      <div className="mt-2 border-b pb-3 md:mt-8">
        <div className="flex gap-5">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-5 w-16" />
          ))}
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
