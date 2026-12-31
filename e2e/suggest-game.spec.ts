import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { ApiUser } from "./support/api";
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

const FAILED = { status: 500, json: { success: false, error: { code: "INTERNAL_ERROR" } } };

async function openSuggestion(page: Page, request: APIRequestContext, label: string) {
  const user = createTestUser(label);
  const api = await ApiUser.register(request, user);
  const group = await api.post("/groups", { name: "Sugestões" });
  await loginViaUi(page, user);
  await page.goto(`/groups/${group.id}`);
  await page.getByRole("button", { name: "Sugerir jogo" }).click();
  return { api, search: page.getByRole("dialog", { name: "Qual jogo você quer jogar?" }) };
}

async function fillNewGame(page: Page, title: string, platform: string) {
  await page.getByLabel("Buscar jogo por título").fill(title);
  await page.getByRole("button", { name: `Cadastrar “${title}”` }).click();
  await page.getByRole("checkbox", { name: platform }).check();
  await page.getByRole("button", { name: "Cadastrar e sugerir" }).click();
}

/** Segura o envio da sugestão até o teste decidir a resposta. */
async function holdSuggestion(page: Page) {
  let answer: (outcome: "accept" | "fail") => void = () => {};
  const outcome = new Promise<"accept" | "fail">((resolve) => (answer = resolve));
  await page.route(/\/queue$/, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    return (await outcome) === "accept" ? route.continue() : route.fulfill(FAILED);
  });
  return answer;
}

test("não cadastra de novo o jogo quando só a sugestão falha", async ({ page, request }) => {
  const { search } = await openSuggestion(page, request, "SuggestRetry");
  const title = `Meio caminho ${crypto.randomUUID().slice(0, 8)}`;
  let registrations = 0;
  page.on("request", (sent) => {
    if (sent.method() === "POST" && sent.url().endsWith("/api/v1/games")) registrations += 1;
  });
  await page.route(/\/queue$/, (route) => route.fulfill(FAILED), { times: 1 });
  await fillNewGame(page, title, "PC");

  await expect(search.getByRole("alert")).toContainText("Não foi possível sugerir o jogo");
  await search.getByRole("button", { name: `${title} PC` }).click();
  await expect(page.getByRole("article", { name: `Jogo na fila: ${title}` })).toBeVisible();
  expect(registrations).toBe(1);
});

test("não repete o erro do cadastro depois de um reenvio que deu certo", async ({
  page,
  request,
}) => {
  const { search } = await openSuggestion(page, request, "SuggestResubmit");
  const title = `Segunda tentativa ${crypto.randomUUID().slice(0, 8)}`;
  await page.route(/\/api\/v1\/games$/, (route) => route.fulfill(FAILED), { times: 1 });
  await fillNewGame(page, title, "PC");
  const newGame = page.getByRole("dialog", { name: "Novo jogo" });
  await expect(newGame.getByRole("alert")).toBeVisible();

  const answer = await holdSuggestion(page);
  await newGame.getByRole("button", { name: "Cadastrar e sugerir" }).click();
  await expect(search).toBeVisible();
  await expect(search.getByRole("alert")).toHaveCount(0);
  answer("accept");
  await expect(page.getByRole("article", { name: `Jogo na fila: ${title}` })).toBeVisible();
});

test("mostra o cadastro que vale e espera a decisão quando o jogo volta ao catálogo", async ({
  page,
  request,
}) => {
  const author = await ApiUser.register(request, createTestUser("OldAuthor"));
  const title = `De volta ${crypto.randomUUID().slice(0, 8)}`;
  const { game } = await author.post("/games", {
    title,
    platforms: ["PC", "Xbox"],
    maxPlayers: 6,
  });
  await author.delete(`/games/${game.id}`);

  await openSuggestion(page, request, "SuggestReactivated");
  let suggestions = 0;
  page.on("request", (sent) => {
    if (sent.method() === "POST" && sent.url().endsWith("/queue")) suggestions += 1;
  });
  await fillNewGame(page, title, "Switch");

  const returned = page.getByRole("dialog", { name: "Esse jogo já tinha cadastro" });
  await expect(returned.getByText("PC, Xbox · até 6 jogadores")).toBeVisible();
  expect(suggestions).toBe(0);
  await returned.getByRole("button", { name: "Sugerir assim mesmo" }).click();
  await expect(page.getByRole("article", { name: `Jogo na fila: ${title}` })).toBeVisible();
});

test("avisa que a sugestão falhou mesmo com o diálogo já fechado", async ({ page, request }) => {
  const { api, search } = await openSuggestion(page, request, "SuggestClosed");
  const title = `Fechado ${crypto.randomUUID().slice(0, 8)}`;
  await api.post("/games", { title, platforms: ["PC"] });
  const answer = await holdSuggestion(page);
  await search.getByLabel("Buscar jogo por título").fill(title);
  await search.getByRole("button", { name: `${title} PC` }).click();
  await page.keyboard.press("Escape");
  await expect(search).toHaveCount(0);
  answer("fail");

  await expect(page.getByText(`${title} não entrou nas sugestões.`)).toBeVisible();
});

test("não fecha o diálogo reaberto quando a sugestão anterior termina", async ({
  page,
  request,
}) => {
  const { api, search } = await openSuggestion(page, request, "SuggestReopened");
  const title = `Reaberto ${crypto.randomUUID().slice(0, 8)}`;
  await api.post("/games", { title, platforms: ["PC"] });
  const answer = await holdSuggestion(page);
  await search.getByLabel("Buscar jogo por título").fill(title);
  await search.getByRole("button", { name: `${title} PC` }).click();
  await page.keyboard.press("Escape");
  await expect(search).toHaveCount(0);
  await page.getByRole("button", { name: "Sugerir jogo" }).click();
  await search.getByLabel("Buscar jogo por título").fill("outro jogo");
  answer("accept");

  await expect(page.getByText(`Boa! ${title} está nas sugestões.`)).toBeVisible();
  await expect(search.getByLabel("Buscar jogo por título")).toHaveValue("outro jogo");
});
