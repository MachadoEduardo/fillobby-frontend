import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { StickerSays } from "@/components/sticker-says";
import { AuthPageLayout } from "./components/auth-page-layout";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const INVALID_LINK_MESSAGE =
  "Link inválido ou expirado. Entre nos seus grupos e toque em Reenviar para receber outro.";

/** Link vencido, já usado ou copiado pela metade. */
const INVALID_LINK_CODES = ["ACCOUNT_TOKEN_INVALID", "VALIDATION_ERROR"];

export function VerifyEmailPage({ token }: { token?: string }) {
  const { refresh } = useAuth();
  const requested = useRef(false);
  const [message, setMessage] = useState("Confirmando seu e-mail...");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    if (!token) {
      setFailed(true);
      setMessage(INVALID_LINK_MESSAGE);
      return;
    }
    void api.auth
      .verifyEmail(token)
      .then(async () => {
        await refresh();
        setMessage("E-mail confirmado. Você já pode continuar.");
      })
      .catch((error: unknown) => {
        setFailed(true);
        if (error instanceof ApiError && INVALID_LINK_CODES.includes(error.code)) {
          setMessage(INVALID_LINK_MESSAGE);
          return;
        }
        setMessage(
          error instanceof ApiError ? error.message : "Não foi possível confirmar o e-mail.",
        );
      });
  }, [token, refresh]);

  return (
    <AuthPageLayout
      title="Verificar e-mail"
      footer={
        <Link
          to="/groups"
          className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
        >
          Ir para meus grupos
        </Link>
      }
    >
      {failed ? (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      ) : (
        <div role="status">
          <StickerSays>
            <p>{message}</p>
          </StickerSays>
        </div>
      )}
    </AuthPageLayout>
  );
}
