import { Gamepad2, LoaderCircle, Plus } from "lucide-react";
import { resolveApiAssetUrl } from "@/lib/api";
import type { Game } from "@/lib/api-types";

export function CatalogOption({
  game,
  queueLabel,
  pending,
  disabled,
  onSuggest,
}: {
  game: Game;
  queueLabel: string | undefined;
  pending: boolean;
  disabled: boolean;
  onSuggest: () => void;
}) {
  const coverUrl = resolveApiAssetUrl(game.coverUrl);

  return (
    <li>
      <button
        type="button"
        disabled={disabled || Boolean(queueLabel)}
        onClick={onSuggest}
        className="flex min-h-14 w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {coverUrl ? (
          <img src={coverUrl} alt="" loading="lazy" className="h-11 w-11 rounded-xl object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Gamepad2 aria-hidden className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block break-words font-bold leading-tight">{game.title}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {game.platforms.join(", ")}
          </span>
        </span>
        {queueLabel && <span className="shrink-0 text-sm font-semibold">{queueLabel}</span>}
        {pending && <LoaderCircle className="h-5 w-5 animate-spin" aria-label="Sugerindo" />}
        {!queueLabel && !pending && <Plus aria-hidden className="mr-1 h-5 w-5 shrink-0" />}
      </button>
    </li>
  );
}
