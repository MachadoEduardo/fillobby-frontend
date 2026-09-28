import { expect, test } from "@playwright/test";
import { createTestUser, E2E_API_URL, registerViaApi } from "./support/users";

test("preserva aba e filtros do grupo ao compartilhar o link e voltar", async ({
  page,
  request,
}) => {
  const user = createTestUser("Navigation");
  await registerViaApi(request, user);
  const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
    data: { email: user.email, password: user.password },
  });
  expect(login.ok(), await login.text()).toBe(true);
  const session = (await login.json()).data as { token: string; user: unknown };
  const created = await request.post(`${E2E_API_URL}/api/v1/groups`, {
    headers: { Authorization: `Bearer ${session.token}` },
    data: { name: `Navegação ${crypto.randomUUID().slice(0, 8)}` },
  });
  expect(created.ok(), await created.text()).toBe(true);
  const groupId = (await created.json()).data.id;
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("fillobby.token", token);
    localStorage.setItem("fillobby.user", JSON.stringify(user));
  }, session);

  await page.goto(`/groups/${groupId}`);
  await expect(page.getByRole("tab", { name: "Fila" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Atualizado em/)).toBeVisible();
  await page.route(`**/api/v1/groups/${groupId}/queue*`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.getByRole("button", { name: "Atualizar", exact: true }).click();
  await expect(page.getByTestId("polling-indicator")).toBeVisible();
  await expect(page.getByTestId("polling-indicator")).toBeHidden();
  await page.getByRole("tab", { name: "Histórico" }).click();
  await page.getByLabel("A partir de").fill("2026-09-01");
  await expect(page).toHaveURL(/tab=history/);
  await expect(page).toHaveURL(/from=2026-09-01/);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Histórico" })).toHaveAttribute(
    "data-state",
    "active",
  );
  await expect(page.getByLabel("A partir de")).toHaveValue("2026-09-01");
  await page.getByRole("tab", { name: "Fila" }).click();
  await page.goBack();
  await expect(page.getByRole("tab", { name: "Histórico" })).toHaveAttribute(
    "data-state",
    "active",
  );
  await page.goto(`/groups/${groupId}?tab=invalid&page=-1`);
  await expect(page.getByRole("tab", { name: "Fila" })).toHaveAttribute("data-state", "active");
});

test("preserva filtros do catálogo no link e no histórico do navegador", async ({
  page,
  request,
}) => {
  const user = createTestUser("CatalogNavigation");
  await registerViaApi(request, user);
  const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
    data: { email: user.email, password: user.password },
  });
  expect(login.ok(), await login.text()).toBe(true);
  const session = (await login.json()).data as { token: string; user: unknown };
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("fillobby.token", token);
    localStorage.setItem("fillobby.user", JSON.stringify(user));
  }, session);

  await page.goto("/games");
  await expect(page.getByLabel("Buscar por título")).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("Buscar por título").fill("Teste navegação");
  await expect(page).toHaveURL(/q=Teste/);
  await page.getByRole("combobox", { name: "Filtrar por plataforma" }).click();
  await page.getByRole("option", { name: "PC" }).click();
  await expect(page).toHaveURL(/platform=PC/);
  await page.reload();
  await expect(page.getByLabel("Buscar por título")).toHaveValue("Teste navegação");
  await expect(page.getByRole("combobox", { name: "Filtrar por plataforma" })).toHaveText("PC");
});
