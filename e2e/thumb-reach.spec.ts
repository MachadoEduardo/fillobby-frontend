import { expect, test, type Locator, type Page } from "@playwright/test";
import { ApiUser } from "./support/api";
import { createTestUser, loginViaUi } from "./support/users";

const PHONES = [
  { width: 390, height: 844 },
  { width: 375, height: 812 },
  // Alturas que sobram com as barras do navegador à mostra, e o menor celular atendido.
  { width: 390, height: 664 },
  { width: 375, height: 635 },
  { width: 375, height: 553 },
  { width: 320, height: 568 },
];

/** Visível sem rolar: inteiro na tela e com nada por cima, nem a navegação inferior. */
async function expectWithinReach(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const box = (await target.boundingBox())!;
  const navigation = (await page
    .getByRole("navigation", { name: "Navegação principal" })
    .boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(navigation.y);
  const covered = await target.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
    return !(onTop && element.contains(onTop));
  });
  expect(covered).toBe(false);
}

test("quem falta confirmar vê o jogo e a ação sem rolar, mesmo com outra partida em andamento", async ({
  browser,
  request,
}) => {
  const owner = createTestUser("ReachOwner");
  const member = createTestUser("ReachMember");
  const ownerApi = await ApiUser.register(request, owner);
  const memberApi = await ApiUser.register(request, member);
  const group = await ownerApi.post("/groups", {
    name: "Turma do Sofá",
    description: "Jogatina de sexta depois da janta, com quem aparecer e sem hora para acabar.",
  });
  await memberApi.post("/groups/join", { inviteCode: group.inviteCode });

  const suffix = crypto.randomUUID().slice(0, 5);
  const playingTitle = `Em andamento ${suffix}`;
  const lobbyTitle = `Corrida de Kart Maluca do Bairro ${suffix}`;
  const playing = await ownerApi.openSession(group.id, playingTitle);
  const lobby = await ownerApi.openSession(group.id, lobbyTitle);
  for (const api of [ownerApi, memberApi]) {
    await api.post(`${playing}/participants/me`);
    await api.post(`${playing}/ready`);
    await api.post(`${lobby}/participants/me`);
  }
  await ownerApi.post(`${playing}/start`);

  for (const user of [owner, member]) {
    const context = await browser.newContext({ viewport: PHONES[0] });
    const page = await context.newPage();
    await loginViaUi(page, user);
    for (const phone of PHONES) {
      await page.setViewportSize(phone);
      await page.goto(`/groups/${group.id}?tab=sessions`);
      const card = page.getByRole("article", { name: `Partida: ${lobbyTitle}` });
      await expect(page.getByText("Seu e-mail ainda não foi verificado.")).toBeVisible();
      await expectWithinReach(page, card.getByRole("heading", { name: lobbyTitle }));
      await expectWithinReach(page, card.getByRole("button", { name: "Estou pronto" }));
      if (user === owner) {
        await expectWithinReach(page, page.getByLabel("Código de convite"));
        await expectWithinReach(page, page.getByRole("button", { name: "Convidar" }));
      }
    }
    await context.close();
  }

  // Confirmar não tira a partida do lugar, e o foco continua no botão que desfaz.
  const context = await browser.newContext({ viewport: PHONES[0] });
  const page = await context.newPage();
  await loginViaUi(page, member);
  await page.goto(`/groups/${group.id}?tab=sessions`);
  await page.getByRole("button", { name: `Estou pronto para ${lobbyTitle}`, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Não estou pronto" })).toBeFocused();
  await expect(page.getByRole("article").first()).toHaveAccessibleName(`Partida: ${lobbyTitle}`);

  // Com a barra de gestos do iPhone, a navegação sobe e o foco pelo teclado não para atrás dela.
  await page.setViewportSize({ width: 375, height: 553 });
  await page.reload();
  await page.evaluate(() => document.documentElement.style.setProperty("--safe-bottom", "34px"));
  const navigation = page.getByRole("navigation", { name: "Navegação principal" });
  const { y, height } = (await navigation.boundingBox())!;
  expect(y + height).toBe(553 - 34);
  await page.getByRole("button", { name: `Não estou pronto para ${lobbyTitle}` }).focus();
  const leave = page.getByRole("button", { name: "Sair da partida" });
  await leave.evaluate((button) =>
    window.scrollBy(0, button.getBoundingClientRect().bottom - window.innerHeight),
  );
  await page.keyboard.press("Tab");
  await expect(leave).toBeFocused();
  const focused = (await leave.boundingBox())!;
  expect(focused.y + focused.height).toBeLessThanOrEqual(y);
  await context.close();
});

test("o primeiro voto da fila aparece sem rolar", async ({ browser, request }) => {
  const owner = createTestUser("VoteOwner");
  const member = createTestUser("VoteMember");
  const ownerApi = await ApiUser.register(request, owner);
  const memberApi = await ApiUser.register(request, member);
  const group = await ownerApi.post("/groups", {
    name: "Turma do Sofá",
    description: "Jogatina de sexta depois da janta, com quem aparecer e sem hora para acabar.",
  });
  await memberApi.post("/groups/join", { inviteCode: group.inviteCode });
  const suffix = crypto.randomUUID().slice(0, 5);
  const candidateIds = [];
  for (const title of [`Kart ${suffix}`, `Zumbi ${suffix}`])
    candidateIds.push(await ownerApi.suggestGame(group.id, title));
  await ownerApi.post(`/groups/${group.id}/voting-rounds`, { candidateIds });

  for (const user of [owner, member]) {
    const context = await browser.newContext({ viewport: PHONES[0] });
    const page = await context.newPage();
    await loginViaUi(page, user);
    for (const phone of PHONES) {
      await page.setViewportSize(phone);
      await page.goto(`/groups/${group.id}`);
      await expectWithinReach(page, page.getByRole("button", { name: /^Votar em/ }).first());
    }
    await context.close();
  }
});
