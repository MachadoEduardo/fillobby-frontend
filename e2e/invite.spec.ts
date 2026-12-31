import { expect, test } from "@playwright/test";
import { ApiUser } from "./support/api";
import { createTestUser, E2E_API_URL, registerViaApi } from "./support/users";

test("vê o grupo do convite, cria a conta e só entra no grupo ao confirmar", async ({
  page,
  request,
}) => {
  const owner = createTestUser("InviteOwner");
  const guest = createTestUser("InviteGuest");
  const groupName = `Grupo convite ${crypto.randomUUID().slice(0, 8)}`;
  await registerViaApi(request, owner);

  const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
    data: { email: owner.email, password: owner.password },
  });
  expect(login.ok(), await login.text()).toBe(true);
  const { data: auth } = await login.json();
  const created = await request.post(`${E2E_API_URL}/api/v1/groups`, {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: { name: groupName },
  });
  expect(created.ok(), await created.text()).toBe(true);
  const { data: group } = await created.json();
  const invitePath = `/invite/${group.inviteCode}`;
  let joinRequests = 0;
  page.on("request", (outgoing) => {
    if (outgoing.url().endsWith("/api/v1/groups/join") && outgoing.method() === "POST")
      joinRequests++;
  });

  await page.goto(invitePath);
  await expect(
    page.getByRole("heading", { name: `Convite para o grupo ${groupName}` }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(new RegExp(`/register\\?invite=${group.inviteCode}$`));
  await expect(page.getByRole("button", { name: "Criar conta" })).toBeEnabled();
  await page.getByLabel("Nome", { exact: true }).fill(guest.name);
  await page.getByLabel("E-mail", { exact: true }).fill(guest.email);
  await page.getByLabel("Senha", { exact: true }).fill(guest.password);
  await page.getByLabel("Confirmar senha", { exact: true }).fill(guest.password);
  expect(
    await page.locator("form").evaluate((form) =>
      Array.from(form.querySelectorAll("input"))
        .filter((input) => !input.checkValidity())
        .map((input) => input.id),
    ),
  ).toEqual([]);
  const registration = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/auth/register") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Criar conta" }).click();
  expect((await registration).ok()).toBe(true);

  await expect(page).toHaveURL(new RegExp(`${invitePath}$`));
  expect(joinRequests).toBe(0);
  const firstJoin = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/groups/join") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Entrar no grupo" }).click();
  expect((await firstJoin).status()).toBe(201);
  await expect(page.getByRole("heading", { name: groupName })).toBeVisible();
  await expect(page.getByText("Sugira o primeiro", { exact: false })).toBeVisible();

  await page.goto(invitePath);
  const repeatedJoin = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/groups/join") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Entrar no grupo" }).click();
  expect((await repeatedJoin).status()).toBe(200);
  await expect(page.getByRole("heading", { name: groupName })).toBeVisible();
});

test("explica que o convite não vale mais e não oferece cadastro", async ({ page }) => {
  await page.goto("/invite/INEXISTENTE");

  await expect(page.getByRole("heading", { name: "Este convite não vale mais" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir para o início" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar conta" })).toHaveCount(0);
});

test("leva ao login com o convite quando a entrada automática falha após o cadastro", async ({
  page,
  request,
}) => {
  const owner = await ApiUser.register(request, createTestUser("FailedLoginOwner"));
  const group = await owner.post("/groups", { name: "Entrada manual" });
  const guest = createTestUser("FailedLoginGuest");
  await page.route("**/api/v1/auth/login", (route) => route.abort());

  await page.goto(`/register?invite=${group.inviteCode}`);
  await expect(page.getByRole("button", { name: "Criar conta" })).toBeEnabled();
  await page.getByLabel("Nome", { exact: true }).fill(guest.name);
  await page.getByLabel("E-mail", { exact: true }).fill(guest.email);
  await page.getByLabel("Senha", { exact: true }).fill(guest.password);
  await page.getByLabel("Confirmar senha", { exact: true }).fill(guest.password);
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByText("Conta criada! Entre para continuar.")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/login\\?invite=${group.inviteCode}$`));
});
