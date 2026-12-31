import { expect, test, type Locator, type Page } from "@playwright/test";
import { createTestUser, E2E_API_URL, registerViaUi } from "./support/users";

test("conclui o fluxo central de uma partida entre dois membros", async ({ browser, request }) => {
  const ownerContext = await browser.newContext();
  const memberContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  const memberPage = await memberContext.newPage();
  const owner = createTestUser("Owner");
  const member = createTestUser("Member");
  const suffix = crypto.randomUUID().slice(0, 8);
  const groupName = `Lobby E2E ${suffix}`;
  const gameName = `Game E2E ${suffix}`;

  try {
    await test.step("cadastrar e autenticar os dois usuários pela interface", async () => {
      await registerViaUi(ownerPage, owner);
      await registerViaUi(memberPage, member);
    });

    let groupUrl = "";
    let inviteCode = "";

    await test.step("criar o grupo e obter seu convite", async () => {
      await ownerPage.getByRole("button", { name: "Novo grupo" }).click();
      await ownerPage.getByLabel("Nome do grupo").fill(groupName);
      await ownerPage.getByRole("button", { name: "Criar grupo", exact: true }).click();

      const groupLink = ownerPage.getByRole("link", { name: `Abrir o grupo ${groupName}` });
      await expect(groupLink).toBeVisible();
      await groupLink.click();
      await expect(ownerPage.getByRole("heading", { name: groupName })).toBeVisible();

      groupUrl = new URL(ownerPage.url()).pathname;
      inviteCode = (await ownerPage.getByLabel("Código de convite").textContent())?.trim() ?? "";
      expect(inviteCode).not.toBe("");
    });

    await test.step("entrar no grupo pelo código de convite", async () => {
      await memberPage.getByRole("button", { name: "Entrar por código" }).click();
      await memberPage.getByLabel("Código de convite").fill(inviteCode);
      await memberPage.getByRole("button", { name: "Entrar no grupo", exact: true }).click();

      const groupLink = memberPage.getByRole("link", { name: `Abrir o grupo ${groupName}` });
      await expect(groupLink).toBeVisible();
      await groupLink.click();
      await expect(memberPage.getByRole("heading", { name: groupName })).toBeVisible();
    });

    await test.step("cadastrar um jogo e sugeri-lo na fila", async () => {
      await ownerPage.goto("/games");
      await ownerPage.getByRole("button", { name: "Novo jogo" }).click();
      const gameDialog = ownerPage.getByRole("dialog", { name: "Adicionar jogo" });
      await gameDialog.getByLabel("Título").fill(gameName);
      await gameDialog.getByRole("checkbox", { name: "PC" }).check();
      await gameDialog.getByLabel("Máximo de jogadores").fill("2");
      await gameDialog.getByRole("button", { name: "Adicionar jogo", exact: true }).click();
      // O catálogo é paginado: com muitos jogos no banco, o novo pode cair em outra página.
      await ownerPage.getByLabel("Buscar por título").fill(gameName);
      await expect(ownerPage.getByText(gameName, { exact: true })).toBeVisible();

      await ownerPage.goto(groupUrl);
      await ownerPage.getByRole("button", { name: "Sugerir jogo" }).click();
      const suggestDialog = ownerPage.getByRole("dialog", { name: "Qual jogo você quer jogar?" });
      await suggestDialog.getByLabel("Buscar jogo por título").fill(gameName);
      await suggestDialog.getByRole("button", { name: new RegExp(gameName) }).click();
      await expect(queueItem(ownerPage, gameName)).toBeVisible();
    });

    await test.step("votar e selecionar os dois participantes", async () => {
      await ownerPage.getByRole("button", { name: "Iniciar votação", exact: true }).click();
      const startDialog = ownerPage.getByRole("dialog", { name: "Escolher jogos da votação" });
      await startDialog.getByText(gameName, { exact: true }).click();
      await startDialog.getByRole("button", { name: "Iniciar com 1 jogo" }).click();
      await expect(
        queueItem(ownerPage, gameName).getByRole("button", { name: "Selecionar participantes" }),
      ).toHaveCount(0);

      await memberPage.goto(groupUrl);
      const memberItem = queueItem(memberPage, gameName);
      await memberItem.getByRole("button", { name: `Votar em ${gameName}` }).click();
      await expect(memberItem.getByRole("button", { name: /Remover voto/ })).toBeVisible();
      await memberItem.getByRole("button", { name: `Ver quem votou em ${gameName}` }).click();
      const votersDialog = memberPage.getByRole("dialog", { name: `Votos de ${gameName}` });
      await expect(votersDialog.getByText(member.name, { exact: true })).toBeVisible();
      await votersDialog.getByRole("button", { name: "Fechar" }).click();

      await ownerPage.reload();
      await ownerPage.getByRole("button", { name: "Encerrar votação" }).click();
      await ownerPage
        .getByRole("dialog", { name: "Encerrar votação?" })
        .getByRole("button", { name: "Confirmar resultado" })
        .click();
      await sessionItem(ownerPage, gameName)
        .getByRole("button", { name: "Selecionar participantes" })
        .click();
      const participantsDialog = ownerPage.getByRole("dialog", {
        name: "Selecionar participantes",
      });
      await participantsDialog.getByRole("checkbox", { name: owner.name }).check();
      await participantsDialog.getByRole("checkbox", { name: member.name }).check();
      await participantsDialog.getByRole("button", { name: "Salvar participantes" }).click();
      await expect(sessionItem(ownerPage, gameName).getByText("Falta você e mais 1")).toBeVisible();
    });

    await test.step("confirmar prontidão, jogar e concluir a partida", async () => {
      await sessionItem(ownerPage, gameName).getByRole("button", { name: "Estou pronto" }).click();

      await expect(memberPage.getByRole("tab", { name: "Fila", exact: true })).toHaveAttribute(
        "data-state",
        "active",
      );
      await memberPage.getByRole("tab", { name: "Partidas", exact: true }).click();
      await sessionItem(memberPage, gameName).getByRole("button", { name: "Estou pronto" }).click();

      await ownerPage.reload();
      const startedResponse = ownerPage.waitForResponse(
        (response) => response.url().endsWith("/start") && response.request().method() === "POST",
      );
      await sessionItem(ownerPage, gameName)
        .getByRole("button", { name: "Iniciar partida" })
        .click();
      const started = await startedResponse;
      expect(started.ok()).toBe(true);
      const gameId = (await started.json()).data.game.id;
      const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
        data: { email: owner.email, password: owner.password },
      });
      expect(login.ok()).toBe(true);
      const token = (await login.json()).data.token;
      const edited = await request.patch(`${E2E_API_URL}/api/v1/games/${gameId}`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { title: `${gameName} editado`, maxPlayers: 1 },
      });
      expect(edited.ok(), await edited.text()).toBe(true);
      await expect(sessionItem(ownerPage, gameName)).toBeVisible();
      await sessionItem(ownerPage, gameName)
        .getByRole("button", { name: "Concluir partida" })
        .click();
      await expect(sessionItem(ownerPage, gameName)).toHaveCount(0);
    });

    await test.step("consultar a partida concluída no histórico", async () => {
      await ownerPage.getByRole("tab", { name: "Histórico" }).click();
      const historyItem = ownerPage.getByRole("article", {
        name: `Partida concluída: ${gameName}`,
      });
      await expect(historyItem).toBeVisible();
      await historyItem.getByRole("button", { name: /Participantes da partida/ }).click();
      await expect(historyItem.getByText(owner.name, { exact: true })).toBeVisible();
      await expect(historyItem.getByText(member.name, { exact: true })).toBeVisible();
    });
  } finally {
    await ownerContext.close();
    await memberContext.close();
  }
});

function queueItem(page: Page, gameName: string): Locator {
  return page.getByRole("article", { name: `Jogo na fila: ${gameName}` });
}
function sessionItem(page: Page, gameName: string): Locator {
  return page.getByRole("article", { name: `Partida: ${gameName}` });
}
