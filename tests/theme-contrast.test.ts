import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

const TEXT_CONTRAST = 4.5;
const CONTROL_CONTRAST = 3;

const textPairs = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["signal-foreground", "signal"],
  ["highlight-foreground", "highlight"],
  ["brand-foreground", "brand"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-muted-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["status-suggested", "card"],
  ["status-voting", "card"],
  ["status-waiting", "card"],
  ["status-ready", "card"],
  ["status-playing", "card"],
  ["status-completed", "card"],
  ["status-cancelled", "card"],
] as const;

const controlPairs = [
  ["input", "background"],
  ["input", "card"],
  ["ring", "background"],
  ["ring", "card"],
  ["sidebar-ring", "sidebar"],
] as const;

function readTokens(selector: string) {
  const block = styles.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, color]) => [name, color]),
  );
}

function luminance(color: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string) {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

describe.each([
  ["claro", ":root"],
  ["escuro", ".dark"],
])("contraste do tema %s", (_theme, selector) => {
  const tokens = readTokens(selector);

  it.each(textPairs)("mantém o texto %s legível sobre %s", (text, surface) => {
    expect(contrast(tokens[text], tokens[surface])).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it.each(controlPairs)("mantém o contorno %s visível sobre %s", (outline, surface) => {
    expect(contrast(tokens[outline], tokens[surface])).toBeGreaterThanOrEqual(CONTROL_CONTRAST);
  });
});

describe.each([
  [".album-page", "signal"],
  [".voting-page", "highlight"],
])("contraste do bloco %s", (selector, block) => {
  const tokens = {
    ...readTokens(":root"),
    ...readTokens(":is(.album-page, .voting-page)"),
    ...readTokens(selector),
  };
  const colorOf = (name: string) => tokens[name === "block" ? block : name];

  it.each([
    ["foreground", "block"],
    ["foreground", "background"],
    ["muted-foreground", "block"],
    ["primary-foreground", "primary"],
    ["accent-foreground", "accent"],
  ])("%s sobre %s", (text, surface) => {
    expect(contrast(colorOf(text), colorOf(surface))).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it.each([
    ["input", "block"],
    ["input", "background"],
    ["ring", "block"],
  ])("controle %s sobre %s", (control, surface) => {
    expect(contrast(colorOf(control), colorOf(surface))).toBeGreaterThanOrEqual(CONTROL_CONTRAST);
  });
});
