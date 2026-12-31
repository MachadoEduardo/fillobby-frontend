import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STICKERS } from "../src/lib/api-types";
import { stickerLabels, stickerUrl } from "../src/lib/stickers";

describe("stickers", () => {
  it.each(STICKERS)("has a drawing and a label for %s", (sticker) => {
    expect(existsSync(`public${stickerUrl(sticker)}`)).toBe(true);
    expect(existsSync(`public${stickerUrl(sticker, { sleeping: true })}`)).toBe(true);
    expect(stickerLabels[sticker]).toBeTruthy();
  });

  it("does not ship drawings outside the API contract", () => {
    expect(readdirSync("public/stickers").sort()).toEqual(
      STICKERS.flatMap((sticker) => [`${sticker}.svg`, `${sticker}-sleeping.svg`]).sort(),
    );
  });
});
