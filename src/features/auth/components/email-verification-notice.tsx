import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";

export function EmailVerificationNotice() {
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    try {
      await api.auth.resendVerification();
      toast.success("Enviamos um link de verificação para seu e-mail.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível enviar o e-mail.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground"
    >
      <span>Seu e-mail ainda não foi verificado.</span>
      <Button type="button" size="sm" variant="outline" disabled={sending} onClick={resend}>
        {sending ? "Enviando..." : "Reenviar verificação"}
      </Button>
    </div>
  );
}
