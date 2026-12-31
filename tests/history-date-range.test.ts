import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { localDayRange } from "../src/features/groups/components/history/history-date-range";

describe("período do histórico", () => {
  const originalTimeZone = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "America/Sao_Paulo";
  });

  afterAll(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it("inclui a partida concluída à noite no dia que a pessoa vê", () => {
    const { from, to } = localDayRange("2026-12-10", "2026-12-10");
    const endedAt = new Date("2026-12-10T22:00:00-03:00").toISOString();

    expect(from).toBe("2026-12-10T03:00:00.000Z");
    expect(to).toBe("2026-12-11T02:59:59.999Z");
    expect(endedAt >= from! && endedAt <= to!).toBe(true);
  });

  it("não envia a data que não foi escolhida", () => {
    expect(localDayRange("", "2026-12-10").from).toBeUndefined();
    expect(localDayRange("2026-12-10", "").to).toBeUndefined();
  });
});
