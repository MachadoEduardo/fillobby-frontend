import type { Sticker } from "@/lib/api-types";
import { stickerUrl } from "@/lib/stickers";
import { cn } from "@/lib/utils";

const CONVERSATION: { name: string; sticker: Sticker; line: string }[] = [
  { name: "Rafa", sticker: "dj", line: "Bora jogar o quê hoje?" },
  { name: "Bia", sticker: "punk", line: "Tanto faz." },
  { name: "Vó Nair", sticker: "grandma", line: "Tanto faz não é jogo. Sugeri corrida de kart." },
];

export function SuggestExample() {
  return (
    <section aria-labelledby="suggest-title">
      <h2 id="suggest-title" className="page-heading text-balance">
        “Tanto faz” não entra na fila
      </h2>
      <p className="mt-2 max-w-md">
        Quem quer jogar alguma coisa sugere. O jogo fica na fila do grupo e não some na conversa.
      </p>
      <ul className="mt-6 space-y-3">
        {CONVERSATION.map(({ name, sticker, line }, index) => {
          const right = index % 2 === 1;
          return (
            <li key={name} className={cn("flex items-end gap-3", right && "flex-row-reverse")}>
              <img src={stickerUrl(sticker)} alt="" loading="lazy" className="h-16 w-16 shrink-0" />
              <p
                className={cn(
                  "min-w-0 rounded-3xl bg-muted px-4 py-3",
                  right ? "rounded-br-sm" : "rounded-bl-sm",
                )}
              >
                <span className="block text-sm font-bold">{name}</span>
                {line}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
