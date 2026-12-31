import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, LogOut, Share2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Group } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/features/groups/components/role-badge";

export function GroupHeader({ group }: { group: Group }) {
  const inviteCode = group.inviteCode;

  async function shareInvite() {
    if (!inviteCode) return;
    const url = new URL(`/invite/${encodeURIComponent(inviteCode)}`, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Convite para ${group.name}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link do convite copiado!");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Não foi possível compartilhar o convite.");
    }
  }

  return (
    <section className="dark rounded-3xl bg-brand p-3 text-brand-foreground short:px-2 short:py-1 sm:px-7 sm:py-8">
      <div className="flex flex-wrap items-start gap-x-1 gap-y-2 sm:gap-4">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="shrink-0 text-brand-foreground/65 hover:bg-white/8 hover:text-brand-foreground"
        >
          <Link to="/groups" aria-label="Voltar para grupos">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/8 font-mono text-lg font-semibold tracking-tight text-highlight sm:flex">
          {group.name.slice(0, 2).toLocaleUpperCase("pt-BR")}
        </div>
        <div className="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-44">
          <div className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight short:text-xl sm:text-4xl">
              {group.name}
            </h1>
            <RoleBadge role={group.role} />
          </div>
          {group.description && (
            <p className="line-clamp-2 max-w-2xl text-sm leading-snug text-brand-foreground/65 short:sr-only sm:mt-2 sm:leading-relaxed sm:line-clamp-none">
              {group.description}
            </p>
          )}
          {inviteCode && (
            <div className="-ml-10 mt-1 flex flex-wrap items-center gap-1 short:mt-0 sm:ml-0 sm:mt-5 sm:gap-2">
              <span className="hidden text-xs text-brand-foreground/65 sm:inline">Convite</span>
              <code
                aria-label="Código de convite"
                className="mono-data rounded-lg border border-white/12 bg-white/8 px-2 py-1.5 text-sm font-semibold short:px-1.5 short:text-xs sm:px-3 sm:tracking-[0.16em] text-brand-foreground"
              >
                {inviteCode}
              </code>
              <Button
                variant="ghost"
                size="sm"
                className="px-3.5 text-brand-foreground/65 hover:bg-white/8 hover:text-brand-foreground sm:px-4"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(inviteCode);
                    toast.success("Código copiado!");
                  } catch {
                    toast.error("Não foi possível copiar o código.");
                  }
                }}
              >
                <Copy aria-hidden />
                <span className="max-sm:sr-only">Copiar código</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="px-3 text-brand-foreground/65 short:px-2 hover:bg-white/8 hover:text-brand-foreground sm:px-4"
                onClick={shareInvite}
              >
                <Share2 aria-hidden /> Convidar
              </Button>
            </div>
          )}
        </div>
        {group.role !== "OWNER" && <LeaveGroupButton group={group} />}
      </div>
    </section>
  );
}

function LeaveGroupButton({ group }: { group: Group }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const leaveGroup = useMutation({
    mutationFn: () => api.groups.leave(group.id),
    onSuccess: () => {
      toast.success("Você saiu do grupo.");
      queryClient.removeQueries({ queryKey: queryKeys.group.detail(group.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all() });
      navigate({ to: "/groups" });
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Erro ao sair."),
  });

  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-brand-foreground/65 hover:bg-white/8 hover:text-brand-foreground max-sm:ml-8 max-sm:-mt-2"
      disabled={leaveGroup.isPending}
      onClick={() => {
        if (confirm(`Sair de "${group.name}"?`)) leaveGroup.mutate();
      }}
    >
      <LogOut className="mr-1 h-3 w-3" />
      {leaveGroup.isPending ? "Saindo..." : "Sair do grupo"}
    </Button>
  );
}
