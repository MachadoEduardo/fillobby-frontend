import { Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthFormField } from "./components/auth-form-field";
import { AuthPageLayout } from "./components/auth-page-layout";
import { StickerSays } from "@/components/sticker-says";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => setIsHydrated(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    try {
      await api.auth.forgotPassword(email);
      setSent(true);
    } catch {
      toast.error("Não foi possível processar a solicitação. Tente novamente.");
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthPageLayout
      title="Recuperar senha"
      description={sent ? undefined : "Informe seu e-mail para receber um link de recuperação."}
      footer={
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
        >
          Voltar ao login
        </Link>
      }
    >
      {sent ? (
        <div role="status">
          <StickerSays>
            <p>Se o e-mail estiver cadastrado, enviaremos um link de recuperação.</p>
          </StickerSays>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <AuthFormField
            id="email"
            label="E-mail"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
          <Button type="submit" disabled={!isHydrated || sending} className="w-full">
            {sending ? "Enviando..." : "Enviar link"}
          </Button>
        </form>
      )}
    </AuthPageLayout>
  );
}
