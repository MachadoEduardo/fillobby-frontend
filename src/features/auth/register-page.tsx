import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthPageLayout } from "@/features/auth/components/auth-page-layout";
import { SignedInRedirect } from "@/features/auth/components/signed-in-redirect";
import { Button } from "@/components/ui/button";
import { useInvite } from "@/features/groups/hooks/use-invite";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type FieldErrors = Record<string, string[]>;

function getFieldErrors(error: ApiError) {
  return error.details.reduce<FieldErrors>((errors, detail) => {
    const field = detail.field.split(".").at(-1);
    if (!field) return errors;

    errors[field] = [...(errors[field] ?? []), detail.message];
    return errors;
  }, {});
}

export function RegisterPage({ inviteCode }: { inviteCode?: string }) {
  const { login, isLoading, isAuthenticated } = useAuth();
  const { groupName } = useInvite(inviteCode);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  function clearFieldError(field: string) {
    setFieldErrors((currentErrors) => {
      if (!currentErrors[field]) return currentErrors;

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
  }

  async function signIn() {
    try {
      await login(email, password);
      toast.success("Conta criada!");
    } catch {
      // A conta já existe: repetir o cadastro daria e-mail duplicado.
      toast.success("Conta criada! Entre para continuar.");
      void navigate({ to: "/login", search: { invite: inviteCode } });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({
        confirmPassword: ["A confirmação da senha não confere."],
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await api.auth.register({ name, email, password, confirmPassword });
      await signIn();
    } catch (error) {
      if (!(error instanceof ApiError)) {
        toast.error("Erro ao cadastrar.");
        return;
      }

      const nextFieldErrors = getFieldErrors(error);
      if (Object.keys(nextFieldErrors).length === 0) {
        toast.error(error.message);
        return;
      }

      setFieldErrors(nextFieldErrors);
      toast.error("Revise os campos destacados.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAuthenticated) return <SignedInRedirect inviteCode={inviteCode} />;

  return (
    <AuthPageLayout
      title="Crie sua conta"
      description={
        groupName
          ? `Depois é só confirmar sua entrada em ${groupName}.`
          : "Comece a organizar as partidas, reunir votos e acompanhar quem está pronto para jogar."
      }
      mobileEyebrow="Seu lobby começa aqui"
      footer={
        <>
          Já tem conta?{" "}
          <Link
            to="/login"
            search={{ invite: inviteCode }}
            className="font-semibold text-primary transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthFormField
          id="name"
          label="Nome"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError("name");
          }}
          autoComplete="name"
          errors={fieldErrors.name}
        />
        <AuthFormField
          id="email"
          label="E-mail"
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError("email");
          }}
          autoComplete="email"
          errors={fieldErrors.email}
        />
        <AuthFormField
          id="password"
          label="Senha"
          type="password"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError("password");
            clearFieldError("confirmPassword");
          }}
          autoComplete="new-password"
          helpText="Mínimo 8 caracteres, com letra maiúscula, minúscula e número."
          errors={fieldErrors.password}
        />
        <AuthFormField
          id="confirm-password"
          label="Confirmar senha"
          type="password"
          required
          minLength={8}
          maxLength={72}
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            clearFieldError("confirmPassword");
          }}
          autoComplete="new-password"
          errors={fieldErrors.confirmPassword}
        />
        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={!isHydrated || isLoading || isSubmitting}
        >
          {isSubmitting ? "Criando conta..." : "Criar conta"}
        </Button>
      </form>
    </AuthPageLayout>
  );
}
