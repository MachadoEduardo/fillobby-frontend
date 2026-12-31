import { expect, test } from "@playwright/test";
import { createTestUser, E2E_API_URL, loginViaUi, registerViaApi } from "./support/users";

test("cadastra um jogo que não existe sem sair da sugestão", async ({ page, request }) => {
  const user = createTestUser("SuggestOwner");
  const title = `Jogo novo ${crypto.randomUUID().slice(0, 8)}`;
  await registerViaApi(request, user);
  const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
    data: { email: user.email, password: user.password },
  });
  const { data: auth } = await login.json();
  const created = await request.post(`${E2E_API_URL}/api/v1/groups`, {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: { name: "Grupo sem jogos" },
  });
  const { data: group } = await created.json();

  await loginViaUi(page, user);
  await page.goto(`/groups/${group.id}`);
  await page.getByRole("button", { name: "Sugerir jogo" }).click();
  const search = page.getByRole("dialog", { name: "Qual jogo você quer jogar?" });
  await search.getByLabel("Buscar jogo por título").fill(title);
  await search.getByRole("button", { name: `Cadastrar “${title}”` }).click();

  const newGame = page.getByRole("dialog", { name: "Novo jogo" });
  await expect(newGame.getByLabel("Título")).toHaveValue(title);
  await newGame.getByRole("checkbox", { name: "PC" }).check();
  await newGame.getByRole("button", { name: "Cadastrar e sugerir" }).click();
  await expect(page.getByRole("article", { name: `Jogo na fila: ${title}` })).toBeVisible();

  await page.getByRole("button", { name: "Sugerir jogo" }).click();
  await search.getByLabel("Buscar jogo por título").fill(title);
  await expect(
    search.getByRole("button", { name: new RegExp(`${title}.*Já sugerido`) }),
  ).toBeDisabled();
});
