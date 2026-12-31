import { expect, test } from "@playwright/test";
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
