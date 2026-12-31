import { Check, Moon } from "lucide-react";
import { useState } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import type { GameSession } from "@/lib/api-types";
import { cn } from "@/lib/utils";

/** Cada jogador ocupa uma vaga: cochilando até confirmar, de olho aberto quando está pronto. */
export function AlbumPage({
  item,
  viewerId,
  emptySlots,
  celebrating,
}: {
  item: GameSession;
  viewerId: string | undefined;
  emptySlots: number;
  celebrating: boolean;
}) {
  // Só anima quem entrou ou mudou de estado depois que a página abriu.
  const [initialReadiness] = useState(
    () => new Map(item.participantIds.map((id) => [id, item.readyUserIds.includes(id)])),
  );
  const slots = item.participants.length + emptySlots;

  return (
    <ul
      aria-label="Jogadores"
      className={cn(
        "grid w-full auto-rows-fr gap-2 sm:grid-cols-4",
        slots === 1 ? "grid-cols-1" : slots <= 4 ? "grid-cols-2" : "grid-cols-3",
      )}
    >
      {item.participants.map((person) => {
        const ready = item.readyUserIds.includes(person.id);
        const StateIcon = ready ? Check : Moon;
        return (
          <li
            key={person.id}
            className={cn(
              "flex min-w-0 flex-col items-center rounded-2xl bg-background px-2 py-3 text-center",
              celebrating && "everyone-ready",
            )}
          >
            <PersonAvatar
              key={String(ready)}
              person={person}
              sleeping={!ready}
              className={cn("h-20 w-20", initialReadiness.get(person.id) !== ready && "sticker-on")}
            />
            <span className="mt-1 line-clamp-2 max-w-full break-words text-sm font-bold">
              {person.id === viewerId ? "Você" : person.name}
            </span>
            {item.status !== "PLAYING" && (
              <span className="flex items-center gap-1 text-sm">
                <StateIcon aria-hidden className="h-3.5 w-3.5 shrink-0" />
                {ready ? "Pronto" : "Cochilando"}
              </span>
            )}
          </li>
        );
      })}
      {Array.from({ length: emptySlots }, (_, index) => (
        <li
          key={`vaga-${index}`}
          aria-hidden
          className="flex min-h-32 items-center justify-center rounded-2xl border-2 border-dashed border-input/60 text-sm font-medium"
        >
          Vaga
        </li>
      ))}
    </ul>
  );
}
