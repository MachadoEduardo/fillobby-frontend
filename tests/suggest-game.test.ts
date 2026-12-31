import { describe, expect, it } from "vitest";
import type { Game, QueueItem } from "../src/lib/api-types";
import {
  gameSummary,
  gameToCreate,
  queueLabels,
} from "../src/features/groups/components/queue/suggest-game";

const game = (title: string) => ({ title }) as Game;

describe("sugerir um jogo", () => {
  it("oferece cadastrar o que foi digitado quando o catálogo não tem", () => {
    expect(gameToCreate("  Hades  ", [])).toBe("Hades");
    expect(gameToCreate("Hades", [game("Hades II")])).toBe("Hades");
  });

  it("não oferece cadastrar um jogo que já existe, com outra caixa ou espaços", () => {
    expect(gameToCreate("it  takes TWO", [game("It Takes Two")])).toBeNull();
  });

  it("não oferece cadastro sem nada digitado", () => {
    expect(gameToCreate("   ", [])).toBeNull();
  });

  it("diz quais jogos o grupo já sugeriu ou está votando", () => {
    const items = [
      { game: { id: "a" }, status: "SUGGESTED" },
      { game: { id: "b" }, status: "VOTING" },
    ] as QueueItem[];

    expect(queueLabels(items)).toEqual(
      new Map([
        ["a", "Já sugerido"],
        ["b", "Em votação"],
      ]),
    );
  });
});

describe("gameSummary", () => {
  it("mostra as plataformas e o limite de jogadores", () => {
    expect(gameSummary({ platforms: ["PC", "Xbox"], maxPlayers: 6 })).toBe(
      "PC, Xbox · até 6 jogadores",
    );
    expect(gameSummary({ platforms: ["PC"], maxPlayers: 1 })).toBe("PC · até 1 jogador");
  });

  it("omite o limite quando o jogo não tem um", () => {
    expect(gameSummary({ platforms: ["PC"], maxPlayers: null })).toBe("PC");
  });
});
