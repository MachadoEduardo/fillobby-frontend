import { expect, test } from "@playwright/test";

// Altura que sobra em um iPhone de 390×844 com as barras do Safari à mostra.
const PHONE = { width: 390, height: 664 };
const AUTH_PAGES = [
  { path: "/login", title: "Entre na sua conta" },
  { path: "/register", title: "Crie sua conta" },
  { path: "/forgot-password", title: "Recuperar senha" },
  { path: "/reset-password?token=teste", title: "Definir nova senha" },
  { path: "/verify-email", title: "Verificar e-mail" },
];

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: PHONE });

  test("a primeira tela da landing traz a galera, a frase e a ação prontas do servidor", async ({
    page,
  }) => {
    await page.goto("/");

    const example = page.getByRole("figure", { name: "Exemplo de partida no Fillobby" });
    await expect(example.getByRole("listitem")).toHaveCount(6);
    await expect(example.getByText("Sua vaga")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Criar meu grupo" })).toBeInViewport({ ratio: 1 });
  });
});

test("o login cabe na primeira tela do celular", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/login");

  await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeInViewport({
    ratio: 1,
  });
});

test("as telas públicas seguem o tema escolhido", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Usar tema escuro" }).click();

  for (const { path, title } of AUTH_PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(21, 22, 30)");
    await page.getByRole("button", { name: "Usar tema claro" }).click();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await page.getByRole("button", { name: "Usar tema escuro" }).click();
  }
});
