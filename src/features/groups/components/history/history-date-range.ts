/** Limites do dia no fuso de quem filtra: a API compara instantes, e a tela mostra a hora local. */
export function localDayRange(from: string, to: string) {
  return {
    from: from ? new Date(`${from}T00:00:00.000`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
  };
}
