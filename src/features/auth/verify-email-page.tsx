import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AuthPageLayout } from "./components/auth-page-layout";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function VerifyEmailPage({ token }: { token?: string }) {
  const { refresh } = useAuth();
  const requested = useRef(false);
  const [message, setMessage] = useState("Confirmando seu e-mail...");

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    if (!token) {
      setMessage("Link inválido. Solicite um novo no seu perfil.");
      return;
    }
    void api.auth
      .verifyEmail(token)
      .then(async () => {
        await refresh();
        setMessage("E-mail confirmado. Você já pode continuar.");
      })
      .catch((error: unknown) => {
        setMessage(
          error instanceof ApiError ? error.message : "Não foi possível confirmar o e-mail.",
        );
      });
  }, [token, refresh]);

  return (
    <AuthPageLayout
      title="Verificar e-mail"
      description={message}
      mobileEyebrow="Sua conta"
      footer={
        <Link to="/groups" className="inline-flex min-h-11 items-center text-primary">
          Ir para meus grupos
        </Link>
      }
    >
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </AuthPageLayout>
  );
}
