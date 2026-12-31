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
      className="mb-3 flex items-center justify-between gap-2 rounded-full bg-card pl-4 text-sm leading-tight text-muted-foreground short:mb-2 md:mb-5"
    >
      <span>Seu e-mail ainda não foi verificado.</span>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="text-foreground underline underline-offset-4"
        disabled={sending}
        onClick={resend}
      >
        {sending ? "Enviando..." : "Reenviar"}
      </Button>
    </div>
  );
}
