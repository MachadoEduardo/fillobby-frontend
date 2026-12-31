import type { Sticker } from "./api-types";

export const stickerLabels: Record<Sticker, string> = {
  streamer: "Streamer",
  nerd: "Nerd",
  dj: "DJ",
  hoodie: "Moletom",
  cap: "Boné",
  kpop: "K-pop",
  wizard: "Mago de RPG",
  grandma: "Vovó gamer",
  support: "Suporte",
  punk: "Punk",
  mustache: "Bigode",
  anime: "Anime",
};

export function stickerUrl(sticker: Sticker, { sleeping = false } = {}) {
  return `/stickers/${sticker}${sleeping ? "-sleeping" : ""}.svg`;
}
