import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { StickerSays } from "@/components/sticker-says";
import { AuthPageLayout } from "./components/auth-page-layout";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const CHECKING_MESSAGE = "Confirmando seu e-mail...";
const INVALID_LINK_MESSAGE =
  "Este link não vale mais. Entre nos seus grupos e, se faltar confirmar o e-mail, toque em Reenviar.";

/** Link vencido, já usado ou copiado pela metade. */
const INVALID_LINK_CODES = ["ACCOUNT_TOKEN_INVALID", "VALIDATION_ERROR"];

export function VerifyEmailPage({ token }: { token?: string }) {
  const { refresh, user, isLoading } = useAuth();
  const requested = useRef(false);
  const [message, setMessage] = useState(CHECKING_MESSAGE);
  const [failed, setFailed] = useState(false);
  // Quem reabre um link já usado não tem o que reenviar.
  const alreadyVerified = failed && Boolean(user?.emailVerified);
  const checkingSession = failed && isLoading;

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

  let statusMessage = message;
  if (checkingSession) statusMessage = CHECKING_MESSAGE;
  else if (alreadyVerified) statusMessage = "Seu e-mail já está confirmado. Você pode continuar.";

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
      {failed && !alreadyVerified && !checkingSession ? (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      ) : (
        <div role="status">
          <StickerSays>
            <p>{statusMessage}</p>
          </StickerSays>
        </div>
      )}
    </AuthPageLayout>
  );
}
