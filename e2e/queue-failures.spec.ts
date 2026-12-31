import { expect, test } from "@playwright/test";
import { ApiUser } from "./support/api";
import { createTestUser, loginViaUi } from "./support/users";

const SERVER_ERROR = { status: 500, json: { success: false, error: { code: "INTERNAL_ERROR" } } };

test("devolve o voto recusado na hora, mesmo sem conseguir recarregar a fila", async ({
  page,
  request,
}) => {
  const owner = createTestUser("RefusedVote");
  const api = await ApiUser.register(request, owner);
  const group = await api.post("/groups", { name: "Voto recusado" });
  const title = `Recusado ${crypto.randomUUID().slice(0, 5)}`;
  const itemId = await api.suggestGame(group.id, title);
  await api.post(`/groups/${group.id}/voting-rounds`, { candidateIds: [itemId] });

  await loginViaUi(page, owner);
  await page.goto(`/groups/${group.id}`);
  const item = page.getByRole("article", { name: `Jogo na fila: ${title}` });
  await expect(item.getByRole("button", { name: `Votar em ${title}` })).toBeVisible();
  await page.route(/\/queue(\?|\/.*\/votes$)/, (route) => route.fulfill(SERVER_ERROR));
  await item.getByRole("button", { name: `Votar em ${title}` }).click();

  await expect(page.getByText("Não foi possível atualizar a fila agora.")).toBeVisible();
  await expect(item.getByRole("button", { name: `Votar em ${title}` })).toBeVisible({
    timeout: 1_000,
  });
});

test("avisa e atualiza a tela de quem vota quando a votação acabou de ser encerrada", async ({
  page,
  request,
}) => {
  const owner = createTestUser("ClosingOwner");
  const member = createTestUser("ClosingMember");
  const ownerApi = await ApiUser.register(request, owner);
  const memberApi = await ApiUser.register(request, member);
  const group = await ownerApi.post("/groups", { name: "Votação encerrada" });
  await memberApi.post("/groups/join", { inviteCode: group.inviteCode });
  const title = `Encerrado ${crypto.randomUUID().slice(0, 5)}`;
  const itemId = await ownerApi.suggestGame(group.id, title);
  const round = await ownerApi.post(`/groups/${group.id}/voting-rounds`, {
    candidateIds: [itemId],
  });
  await ownerApi.post(`/groups/${group.id}/queue/${itemId}/votes`);

  await loginViaUi(page, member);
  await page.goto(`/groups/${group.id}`);
  const vote = page.getByRole("button", { name: `Votar em ${title}` });
  await expect(vote).toBeVisible();
  // Segura a atualização periódica para o clique acontecer com a tela desatualizada.
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/(queue|voting-rounds)(\?.*)?$/, async (route) => {
    await released;
    await route.continue().catch(() => {});
  });
  await ownerApi.post(`/groups/${group.id}/voting-rounds/${round.id}/close`);
  await vote.click();

  await expect(page.getByText("O grupo foi atualizado por outra pessoa.")).toBeVisible();
  release();
  await expect(page.getByRole("heading", { name: "Votação aberta" })).toHaveCount(0);
  await expect(page.getByText(`Vencedor: ${title}`, { exact: false })).toBeVisible();
});
