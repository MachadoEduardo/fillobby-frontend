import type { Sticker } from "@/lib/api-types";
import { stickerUrl } from "@/lib/stickers";

const CANDIDATES: { title: string; voters: Sticker[] }[] = [
  { title: "Corrida de kart", voters: ["grandma", "anime", "dj", "punk"] },
  { title: "Zumbis no quintal", voters: ["hoodie", "dj"] },
];
const MOST_VOTES = Math.max(...CANDIDATES.map(({ voters }) => voters.length));

export function VotingExample() {
  return (
    <section aria-labelledby="voting-title">
      <h2 id="voting-title" className="page-heading text-balance">
        Vote em tudo que você toparia
      </h2>
      <p className="mt-2 max-w-md">
        Ninguém precisa escolher um só. O jogo mais votado vira a partida e abre as vagas.
      </p>
      <figure
        aria-label="Exemplo de votação no Fillobby"
        className="voting-page mt-6 space-y-2 rounded-3xl bg-highlight p-4 text-foreground"
      >
        {CANDIDATES.map(({ title, voters }) => (
          <div key={title} className="relative overflow-hidden rounded-2xl bg-background p-3 pb-4">
            <p className="font-display text-lg font-bold">{title}</p>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">
                {voters.length} votos{voters.length === MOST_VOTES && ", na frente"}
              </span>
              <span className="flex">
                {voters.map((sticker) => (
                  <img
                    key={sticker}
                    src={stickerUrl(sticker)}
                    alt=""
                    loading="lazy"
                    className="-ml-2 h-10 w-10"
                  />
                ))}
              </span>
            </div>
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-primary"
              style={{ transform: `scaleX(${voters.length / MOST_VOTES})` }}
            />
          </div>
        ))}
      </figure>
    </section>
  );
}
