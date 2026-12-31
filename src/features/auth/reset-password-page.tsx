import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthFormField } from "./components/auth-form-field";
import { AuthPageLayout } from "./components/auth-page-layout";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";

export function ResetPasswordPage({ token }: { token?: string }) {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => setIsHydrated(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    if (password !== confirmation) {
      toast.error("A confirmação da senha não confere.");
      return;
    }
    setSaving(true);
    try {
      await api.auth.resetPassword(token, password);
      toast.success("Senha atualizada. Entre novamente.");
      navigate({ to: "/login", replace: true });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Não foi possível redefinir a senha.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AuthPageLayout
      title="Definir nova senha"
      description="Escolha uma senha para recuperar sua conta."
      footer={
        <Link
          to="/forgot-password"
          className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
        >
          Solicitar novo link
        </Link>
      }
    >
      {!token ? (
        <p role="alert" className="text-sm text-destructive">
          Link inválido. Solicite um novo.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <AuthFormField
            id="password"
            label="Nova senha"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
          <AuthFormField
            id="confirm-password"
            label="Confirmar senha"
            type="password"
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="new-password"
          />
          <Button type="submit" disabled={!isHydrated || saving} className="w-full">
            {saving ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </form>
      )}
    </AuthPageLayout>
  );
}
