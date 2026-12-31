import { expect, test } from "@playwright/test";
import { createTestUser, loginViaUi, registerViaApi } from "./support/users";

test("mantém a sessão ao recarregar sem guardar JWT no navegador e encerra todos os dispositivos", async ({
  page,
  request,
}) => {
  const user = createTestUser("SecureSession");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  await expect(page.getByText("Seu e-mail ainda não foi verificado.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("fillobby.token"))).toBeNull();

  const renewedOnReload = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/auth/refresh") && response.request().method() === "POST",
  );
  await page.reload();
  expect((await renewedOnReload).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Seus grupos" })).toBeVisible();
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/profile$/);
  await page.getByLabel("Senha atual para exportar ou desativar").fill(user.password);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar meus dados" }).click();
  expect((await download).suggestedFilename()).toBe("fillobby-conta.json");

  await page.getByRole("button", { name: "Sair de todos os dispositivos" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/groups");
  await expect(page).toHaveURL(/\/login$/);
});

test("desativa a conta e mantém recuperação acessível", async ({ page, request }) => {
  const user = createTestUser("Deactivate");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  await page.goto("/profile");
  await page.getByLabel("Senha atual para exportar ou desativar").fill(user.password);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Desativar conta" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await expect(page.getByRole("button", { name: "Enviar link" })).toBeEnabled();
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(
    page.getByText("Se o e-mail estiver cadastrado, enviaremos um link de recuperação."),
  ).toBeVisible();
  await expect(page.getByText("Informe seu e-mail")).toHaveCount(0);
});

test("link de verificação inválido leva a pessoa até o reenvio", async ({ page, request }) => {
  const unknownToken = "a".repeat(64);
  for (const query of ["", "?token=cortado", `?token=${unknownToken}`]) {
    await page.goto(`/verify-email${query}`);
    await expect(page.getByRole("alert")).toContainText("toque em Reenviar");
  }

  const user = createTestUser("InvalidLink");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  await page.goto("/verify-email");
  await page.getByRole("link", { name: "Ir para meus grupos" }).click();
  await expect(page.getByRole("button", { name: "Reenviar" })).toBeVisible();
});

test("link já usado não manda reenviar quem está com o e-mail confirmado", async ({
  page,
  request,
}) => {
  const user = createTestUser("AlreadyVerified");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  await page.route("**/api/v1/auth/refresh", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.data.user.emailVerified = true;
    await route.fulfill({ response, json });
  });
  await page.goto(`/verify-email?token=${"a".repeat(64)}`);

  await expect(page.getByText("Seu e-mail já está confirmado.")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("mantém a sessão quando o servidor está indisponível ao recarregar", async ({
  page,
  request,
}) => {
  const user = createTestUser("Unavailable");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  await page.route("**/api/v1/auth/refresh", (route) => route.fulfill({ status: 502, body: "" }));

  await page.reload();
  await expect(page.getByRole("heading", { name: "Não foi possível conectar" })).toBeVisible();

  await page.unroute("**/api/v1/auth/refresh");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("heading", { name: "Seus grupos" })).toBeVisible();
});

test("leva o visitante ao login quando o servidor volta e recusa a sessão", async ({ page }) => {
  await page.route("**/api/v1/auth/refresh", (route) => route.fulfill({ status: 502, body: "" }));
  await page.goto("/groups");
  await expect(page.getByRole("heading", { name: "Não foi possível conectar" })).toBeVisible();

  await page.unroute("**/api/v1/auth/refresh");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("mantém o acesso quando duas abas renovam a mesma sessão", async ({
  page,
  context,
  request,
}) => {
  const user = createTestUser("MultiTab");
  await registerViaApi(request, user);
  await loginViaUi(page, user);
  const secondPage = await context.newPage();
  await secondPage.goto("/groups");
  await expect(secondPage.getByRole("heading", { name: "Seus grupos" })).toBeVisible();

  await Promise.all([page.reload(), secondPage.reload()]);
  await expect(page.getByRole("heading", { name: "Seus grupos" })).toBeVisible();
  await expect(secondPage.getByRole("heading", { name: "Seus grupos" })).toBeVisible();
});
