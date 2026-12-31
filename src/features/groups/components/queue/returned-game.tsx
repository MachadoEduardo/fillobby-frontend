import { Button } from "@/components/ui/button";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Game } from "@/lib/api-types";
import { gameSummary } from "./suggest-game";

/** O cadastro antigo vale sobre o que foi digitado, então a pessoa confere antes de sugerir. */
export function ReturnedGame({
  game,
  onSuggest,
  onBack,
}: {
  game: Game;
  onSuggest: () => void;
  onBack: () => void;
}) {
  return (
    <div className="overflow-y-auto px-6 pb-6 pt-6">
      <DialogHeader>
        <DialogTitle className="text-2xl">Esse jogo já tinha cadastro</DialogTitle>
        <DialogDescription>
          Ele voltou ao catálogo com os dados de antes. O que você preencheu agora não foi usado.
        </DialogDescription>
      </DialogHeader>
      <div className="mt-4 rounded-2xl bg-background p-4">
        <p className="break-words text-lg font-bold leading-tight">{game.title}</p>
        <p className="text-sm text-muted-foreground">{gameSummary(game)}</p>
        {game.description && <p className="mt-2 break-words text-sm">{game.description}</p>}
      </div>
      <div className="mt-6 grid gap-3">
        <Button type="button" onClick={onSuggest}>
          Sugerir assim mesmo
        </Button>
        <Button type="button" variant="outline" onClick={onBack}>
          Escolher outro jogo
        </Button>
      </div>
    </div>
  );
}
