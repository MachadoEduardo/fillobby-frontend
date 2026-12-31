import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

type AuthFormFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: string;
  helpText?: string;
  errors?: string[];
};

export function AuthFormField({
  id,
  label,
  helpText,
  errors,
  type,
  ...inputProps
}: AuthFormFieldProps) {
  const errorMessages = errors ?? [];
  const helpId = helpText ? `${id}-help` : undefined;
  const errorsId = errorMessages.length ? `${id}-errors` : undefined;
  const describedBy = [inputProps["aria-describedby"], helpId, errorsId].filter(Boolean).join(" ");

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {type === "password" ? (
        <PasswordInput
          {...inputProps}
          id={id}
          aria-invalid={errorsId ? true : inputProps["aria-invalid"]}
          aria-describedby={describedBy || undefined}
        />
      ) : (
        <Input
          {...inputProps}
          id={id}
          type={type}
          aria-invalid={errorsId ? true : inputProps["aria-invalid"]}
          aria-describedby={describedBy || undefined}
        />
      )}
      {helpText && (
        <p id={helpId} className="text-xs leading-relaxed text-muted-foreground">
          {helpText}
        </p>
      )}
      {errorsId && (
        <ul id={errorsId} role="alert" className="space-y-1 text-xs text-destructive">
          {errorMessages.map((message, index) => (
            <li key={`${message}-${index}`}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
