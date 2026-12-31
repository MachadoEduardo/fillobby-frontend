import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInvite } from "@/features/groups/hooks/use-invite";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { queryKeys } from "@/lib/query-keys";

function invitationError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "INVITE_NOT_FOUND")
      return "Este convite não existe ou não está mais válido.";
    if (error.code === "MEMBERSHIP_REMOVED")
      return "Seu acesso a este grupo foi removido. Peça ajuda a um administrador.";
  }
  return "Não foi possível entrar no grupo. Tente novamente.";
}

export function InvitePage({ code }: { code: string }) {
  const { groupName, isLoading, isInvalid } = useInvite(code);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <Link to="/" className="brand-wordmark inline-flex min-h-11 items-center">
        Fillobby
      </Link>
      <section className="w-full max-w-md rounded-3xl bg-card p-6 sm:p-8">
        {isInvalid ? (
          <InvalidInvite />
        ) : (
          <>
            {isLoading ? (
              <div role="status" aria-label="Carregando convite" className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-9 w-3/4" />
              </div>
            ) : (
              <InviteTitle groupName={groupName} />
            )}
            <p className="mt-3 text-muted-foreground">
              Vote no próximo jogo e veja quem está pronto para jogar.
            </p>
            <InviteActions code={code} />
          </>
        )}
      </section>
    </main>
  );
}

function InviteTitle({ groupName }: { groupName: string | undefined }) {
  if (!groupName)
    return <h1 className="text-3xl font-extrabold tracking-tight">Convite para um grupo</h1>;

  return (
    <h1>
      <span className="block text-muted-foreground">Convite para o grupo</span>{" "}
      <span className="mt-1 block break-words text-3xl font-extrabold tracking-tight">
        {groupName}
      </span>
    </h1>
  );
}

function InvalidInvite() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Este convite não vale mais</h1>
      <p className="mt-3 text-muted-foreground">
        O link pode ter sido trocado ou estar incompleto. Peça um novo a quem te convidou.
      </p>
      <Button asChild variant="outline" className="mt-6 w-full">
        <Link to="/">Ir para o início</Link>
      </Button>
    </>
  );
}

function InviteActions({ code }: { code: string }) {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const joinGroup = useMutation({
    mutationFn: () => api.groups.join({ inviteCode: code }),
    onSuccess: (group) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.groups.all() });
      void navigate({ to: "/groups/$groupId", params: { groupId: group.id }, replace: true });
    },
  });

  if (isLoading) return <Skeleton className="mt-6 h-11 w-full rounded-full" />;

  if (!isAuthenticated)
    return (
      <div className="mt-6 grid gap-3">
        <Button asChild>
          <Link to="/register" search={{ invite: code }}>
            Criar conta
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/login" search={{ invite: code }}>
            Já tenho conta
          </Link>
        </Button>
      </div>
    );

  return (
    <div className="mt-6 space-y-4">
      {joinGroup.isError && (
        <p role="alert" className="text-sm text-destructive">
          {invitationError(joinGroup.error)}
        </p>
      )}
      <Button className="w-full" disabled={joinGroup.isPending} onClick={() => joinGroup.mutate()}>
        {joinGroup.isPending ? "Entrando no grupo..." : "Entrar no grupo"}
      </Button>
    </div>
  );
}
