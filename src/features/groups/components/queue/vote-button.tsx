import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

/** aria-disabled, e não disabled, para o foco do teclado continuar no jogo durante o envio. */
export function VoteButton({
  gameTitle,
  voted,
  pending,
  onToggle,
}: {
  gameTitle: string;
  voted: boolean;
  pending: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      variant={voted ? "outline" : "default"}
      className="min-w-24 shrink-0"
      aria-label={voted ? `Votei em ${gameTitle}. Remover voto` : `Votar em ${gameTitle}`}
      aria-disabled={pending}
      onClick={() => {
        if (!pending) onToggle();
      }}
    >
      {voted && <Check aria-hidden className="sticker-on" />}
      {voted ? "Votei" : "Votar"}
    </Button>
  );
}
