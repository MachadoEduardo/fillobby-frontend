import type { Sticker } from "@/lib/api-types";
import { stickerUrl } from "@/lib/stickers";
import { cn } from "@/lib/utils";

const PLAYERS: { name: string; sticker: Sticker; sleeping?: boolean }[] = [
  { name: "Duda", sticker: "anime" },
  { name: "Vó Nair", sticker: "grandma" },
  { name: "Rafa", sticker: "dj" },
  { name: "Téo", sticker: "hoodie", sleeping: true },
  { name: "Bia", sticker: "punk" },
];
const STICKER_INTERVAL_MS = 90;

/** Partida de exemplo das telas públicas: a galera cola na página e falta quem está lendo. */
export function LobbyExample({ className }: { className?: string }) {
  return (
    <figure
      aria-label="Exemplo de partida no Fillobby"
      className={cn("album-page rounded-3xl bg-signal p-4 text-foreground sm:p-6", className)}
    >
      <p className="font-display text-2xl font-extrabold tracking-tight">Corrida de kart</p>
      <p className="font-bold">Falta o Téo acordar. E falta você.</p>
      <ul className="mt-3 grid auto-rows-fr grid-cols-3 gap-2">
        {PLAYERS.map(({ name, sticker, sleeping }, index) => (
          <li
            key={name}
            className="flex min-w-0 flex-col items-center rounded-2xl bg-background px-1 py-2 text-center"
          >
            <img
              src={stickerUrl(sticker, { sleeping })}
              alt=""
              className="sticker-on h-14 w-14 sm:h-20 sm:w-20"
              style={{ animationDelay: `${index * STICKER_INTERVAL_MS}ms` }}
            />
            <span className="max-w-full truncate text-sm font-bold">{name}</span>
          </li>
        ))}
        <li className="flex items-center justify-center rounded-2xl border-2 border-dashed border-input px-1 text-center text-sm font-bold">
          Sua vaga
        </li>
      </ul>
    </figure>
  );
}

/** A mesma página do álbum em uma faixa, para caber acima de um formulário no celular. */
export function LobbyStrip({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "album-page grid grid-cols-5 gap-1.5 rounded-3xl bg-signal p-2.5 text-foreground",
        className,
      )}
    >
      {PLAYERS.slice(0, 4).map(({ name, sticker, sleeping }, index) => (
        <span key={name} className="flex justify-center rounded-2xl bg-background py-1">
          <img
            src={stickerUrl(sticker, { sleeping })}
            alt=""
            className="sticker-on h-12 w-12"
            style={{ animationDelay: `${index * STICKER_INTERVAL_MS}ms` }}
          />
        </span>
      ))}
      <span className="flex items-center justify-center rounded-2xl border-2 border-dashed border-input text-sm font-bold">
        Você
      </span>
    </div>
  );
}
