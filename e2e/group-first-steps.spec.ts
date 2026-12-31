import { expect, test, type Page } from "@playwright/test";
import { ApiUser } from "./support/api";
import { createTestUser, loginViaUi } from "./support/users";

test("Partidas vazia diz o próximo passo de cada papel e leva à Fila", async ({
  browser,
  request,
}) => {
  const owner = createTestUser("EmptyOwner");
  const member = createTestUser("EmptyMember");
  const ownerApi = await ApiUser.register(request, owner);
  const memberApi = await ApiUser.register(request, member);
  const group = await ownerApi.post("/groups", { name: "Turma do Sofá" });
  await memberApi.post("/groups/join", { inviteCode: group.inviteCode });

  for (const [user, nextStep] of [
    [owner, "Abra uma votação na Fila."],
    [member, "Sugira e vote na Fila."],
  ] as const) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await loginViaUi(page, user);
    await page.goto(`/groups/${group.id}?tab=sessions`);
    await expect(page.getByText(nextStep)).toBeVisible();
    await page.getByRole("button", { name: "Ir para a Fila" }).click();
    const queueTab = page.getByRole("tab", { name: "Fila", exact: true });
    await expect(queueTab).toHaveAttribute("data-state", "active");
    await expect(queueTab).toBeFocused();
    await expect(page).not.toHaveURL(/tab=/);
    await context.close();
  }
});

/** Envia o formulário e segura a resposta até o teste liberar. */
async function submitSlowly(page: Page, name: string) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/api\/v1\/groups$/, async (route) => {
    if (route.request().method() === "POST") await released;
    await route.continue();
  });
  await page.getByRole("button", { name: "Novo grupo" }).click();
  await page.getByLabel("Nome do grupo").fill(name);
  await page.getByRole("button", { name: "Criar grupo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Criando grupo..." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  return release;
}

test("criação lenta não tira a pessoa da tela para onde ela foi", async ({ page, request }) => {
  const user = createTestUser("SlowLeave");
  await ApiUser.register(request, user);
  await loginViaUi(page, user);
  const release = await submitSlowly(page, "Turma lenta");
  await page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "Jogos" })
    .click();
  await expect(page).toHaveURL(/\/games$/);
  release();

  await expect(page.getByText("Turma lenta foi criado e está nos seus grupos.")).toBeVisible();
  await expect(page).toHaveURL(/\/games$/);
});

test("criação lenta não fecha o diálogo reaberto nem apaga o texto", async ({ page, request }) => {
  const user = createTestUser("SlowReopen");
  await ApiUser.register(request, user);
  await loginViaUi(page, user);
  const release = await submitSlowly(page, "Turma lenta");
  await page.getByRole("button", { name: "Novo grupo" }).click();
  await page.getByLabel("Nome do grupo").fill("Outra turma");
  release();

  await expect(page.getByText("Turma lenta foi criado e está nos seus grupos.")).toBeVisible();
  await expect(page.getByLabel("Nome do grupo")).toHaveValue("Outra turma");
  await expect(page).toHaveURL(/\/groups$/);
});
