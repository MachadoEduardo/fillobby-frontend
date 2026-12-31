import { expect, type APIRequestContext } from "@playwright/test";
import { E2E_API_URL, registerViaApi, type TestUser } from "./users";

/** Prepara cenários pela API para o teste de tela começar no ponto que interessa. */
export class ApiUser {
  private constructor(
    private readonly request: APIRequestContext,
    private readonly headers: Record<string, string>,
  ) {}

  static async register(request: APIRequestContext, user: TestUser) {
    await registerViaApi(request, user);
    const login = await request.post(`${E2E_API_URL}/api/v1/auth/login`, {
      data: { email: user.email, password: user.password },
    });
    expect(login.ok(), await login.text()).toBe(true);
    return new ApiUser(request, { Authorization: `Bearer ${(await login.json()).data.token}` });
  }

  async post(path: string, data: object = {}) {
    const response = await this.request.post(`${E2E_API_URL}/api/v1${path}`, {
      headers: this.headers,
      data,
    });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return (await response.json()).data;
  }

  async delete(path: string) {
    const response = await this.request.delete(`${E2E_API_URL}/api/v1${path}`, {
      headers: this.headers,
    });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
  }

  async suggestGame(groupId: string, title: string) {
    const { game } = await this.post("/games", { title, platforms: ["PC"], maxPlayers: 4 });
    return (await this.post(`/groups/${groupId}/queue`, { gameId: game.id })).id as string;
  }

  /** Vota e encerra a rodada: o jogo vira uma partida com inscrição aberta. */
  async openSession(groupId: string, title: string) {
    const itemId = await this.suggestGame(groupId, title);
    const round = await this.post(`/groups/${groupId}/voting-rounds`, { candidateIds: [itemId] });
    await this.post(`/groups/${groupId}/queue/${itemId}/votes`);
    await this.post(`/groups/${groupId}/voting-rounds/${round.id}/close`);
    const sessions = await this.request.get(
      `${E2E_API_URL}/api/v1/groups/${groupId}/game-sessions`,
      { headers: this.headers },
    );
    const { gameSessions } = (await sessions.json()).data as {
      gameSessions: { id: string; game: { title: string } }[];
    };
    const { id } = gameSessions.find((session) => session.game.title === title)!;
    return `/groups/${groupId}/game-sessions/${id}`;
  }
}
