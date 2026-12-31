import createClient from "openapi-fetch";
import type { paths } from "./generated/openapi";
import type { ApiErrorPayload, Platform, PublicUser, QueueStatus, Sticker } from "./api-types";

export const API_BASE_URL =
  typeof window === "undefined" ? "http://localhost:5173" : window.location.origin;

export function resolveApiAssetUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value, `${API_BASE_URL}/`).toString();
  } catch {
    return value;
  }
}

let accessToken: string | null = null;
let currentUser: PublicUser | null = null;
let sessionVersion = 0;
let refreshPromise: Promise<{ token: string; user: PublicUser } | null> | null = null;

export function getStoredToken(): string | null {
  return accessToken;
}
export function setStoredToken(token: string | null) {
  sessionVersion += 1;
  accessToken = token;
}
export function getStoredUser(): PublicUser | null {
  return currentUser;
}
export function setStoredUser(user: PublicUser | null) {
  currentUser = user;
}

export class ApiError extends Error {
  code: string;
  status: number;
  details: { field: string; message: string }[];
  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message || "Erro na requisição.");
    this.status = status;
    this.code = payload.code || "UNKNOWN_ERROR";
    this.details = payload.details || [];
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

function buildUrl(path: string, query?: Query): string {
  const url = new URL(API_BASE_URL + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === "") continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

// Listeners for unauthorized (401)
const unauthorizedListeners = new Set<() => void>();
const sessionListeners = new Set<(token: string, user: PublicUser) => void>();
export function onUnauthorized(cb: () => void): () => void {
  unauthorizedListeners.add(cb);
  return () => unauthorizedListeners.delete(cb);
}

export function onSessionUpdated(cb: (token: string, user: PublicUser) => void): () => void {
  sessionListeners.add(cb);
  return () => sessionListeners.delete(cb);
}

// Resolves to null only when the API refuses the session; any other failure rejects, so callers
// can keep the session and try again.
export async function refreshSession() {
  if (refreshPromise) return refreshPromise;
  const version = sessionVersion;
  refreshPromise = (async () => {
    try {
      const renew = () =>
        fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: "POST",
          credentials: "same-origin",
        });
      // Cookies are shared by tabs; serialize rotation to avoid revoking a valid session.
      const locks = globalThis.navigator?.locks;
      const response = locks
        ? await locks.request("fillobby.session.refresh", renew)
        : await renew();
      if (response.status === 401 || response.status === 403) return null;
      if (!response.ok) throw new Error(`Session renewal failed with status ${response.status}`);
      const payload = (await response.json()) as { data: { token: string; user: PublicUser } };
      if (version !== sessionVersion) return null;
      setStoredToken(payload.data.token);
      setStoredUser(payload.data.user);
      sessionListeners.forEach((listener) => listener(payload.data.token, payload.data.user));
      return payload.data;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function fetchWithSession(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const original = new Request(input, { ...init, credentials: "same-origin" });
  let response = await fetch(original.clone());
  if (response.status !== 401 || !original.headers.has("Authorization")) return response;

  const renewed = await refreshSession();
  if (renewed) {
    const headers = new Headers(original.headers);
    headers.set("Authorization", `Bearer ${renewed.token}`);
    response = await fetch(new Request(original, { headers }));
    if (response.status !== 401) return response;
  }
  setStoredToken(null);
  setStoredUser(null);
  unauthorizedListeners.forEach((listener) => listener());
  return response;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  rawBody?: BodyInit;
  contentType?: string;
  query?: Query;
  auth?: boolean;
}

interface ApiResponseEnvelope {
  data?: unknown;
  error?: ApiErrorPayload;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, rawBody, contentType, query, auth = true } = opts;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (rawBody !== undefined && contentType) headers["Content-Type"] = contentType;
  if (auth) {
    const token = getStoredToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetchWithSession(buildUrl(path, query), {
      method,
      headers,
      body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (err) {
    throw new ApiError(0, {
      code: "NETWORK_ERROR",
      message: "Não foi possível conectar. Verifique sua conexão.",
      details: [],
    });
  }

  let json: ApiResponseEnvelope | null = null;
  const text = await response.text();
  if (text) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "object" && parsed !== null) {
        json = parsed as ApiResponseEnvelope;
      }
    } catch {
      // ignore
    }
  }

  if (!response.ok) {
    const payload: ApiErrorPayload = json?.error || {
      code: "UNKNOWN_ERROR",
      message: `Erro ${response.status}.`,
      details: [],
    };
    throw new ApiError(response.status, payload);
  }

  return (json?.data ?? json) as T;
}

const client = createClient<paths>({
  baseUrl: API_BASE_URL,
  fetch: (input) => fetchWithSession(input),
});

client.use({
  onRequest({ request }) {
    const token = getStoredToken();
    if (token && !/\/api\/v1\/auth\/(login|register)$/.test(new URL(request.url).pathname)) {
      request.headers.set("Authorization", `Bearer ${token}`);
    }
    return request;
  },
});

async function unwrap<T extends { success: true; data: unknown }>(
  result: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T extends { success: true; data: infer D } ? D : never> {
  let resolved: Awaited<typeof result>;
  try {
    resolved = await result;
  } catch {
    throw new ApiError(0, {
      code: "NETWORK_ERROR",
      message: "Não foi possível conectar. Verifique sua conexão.",
      details: [],
    });
  }
  if (resolved.response.ok && resolved.data) {
    return resolved.data.data as T extends { success: true; data: infer D } ? D : never;
  }
  const envelope = resolved.error as { error?: ApiErrorPayload } | undefined;
  const payload = envelope?.error ?? {
    code: "UNKNOWN_ERROR",
    message: `Erro ${resolved.response.status}.`,
    details: [],
  };
  throw new ApiError(resolved.response.status, payload);
}

// ============ AUTH ============
export const api = {
  auth: {
    register: (
      input: paths["/api/v1/auth/register"]["post"]["requestBody"]["content"]["application/json"],
    ) => unwrap(client.POST("/api/v1/auth/register", { body: input })),
    login: (
      input: paths["/api/v1/auth/login"]["post"]["requestBody"]["content"]["application/json"],
    ) => unwrap(client.POST("/api/v1/auth/login", { body: input })),
    me: () => unwrap(client.GET("/api/v1/auth/me")),
    refresh: refreshSession,
    logout: () => unwrap(client.POST("/api/v1/auth/logout")),
    logoutAll: () => unwrap(client.POST("/api/v1/auth/logout-all")),
    resendVerification: () => unwrap(client.POST("/api/v1/auth/verify/resend")),
    verifyEmail: (token: string) => unwrap(client.POST("/api/v1/auth/verify", { body: { token } })),
    forgotPassword: (email: string) =>
      unwrap(client.POST("/api/v1/auth/password/forgot", { body: { email } })),
    resetPassword: (token: string, password: string) =>
      unwrap(client.POST("/api/v1/auth/password/reset", { body: { token, password } })),
  },

  // ============ PROFILE ============
  profile: {
    update: (input: { name: string }) => unwrap(client.PATCH("/api/v1/profile", { body: input })),
    changePassword: (input: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => unwrap(client.PATCH("/api/v1/profile/password", { body: input })),
    updatePreferences: (preferredPlatforms: Platform[]) =>
      unwrap(client.PATCH("/api/v1/profile/preferences", { body: { preferredPlatforms } })),
    updateSticker: (sticker: Sticker) =>
      unwrap(client.PATCH("/api/v1/profile/sticker", { body: { sticker } })),
    uploadAvatar: (file: File) =>
      request<PublicUser>("/api/v1/profile/avatar", {
        method: "PUT",
        rawBody: file,
        contentType: file.type,
      }),
    removeAvatar: () => unwrap(client.DELETE("/api/v1/profile/avatar")),
    exportAccount: (password: string) =>
      unwrap(client.POST("/api/v1/profile/export", { body: { password } })),
    deactivateAccount: (password: string) =>
      unwrap(client.POST("/api/v1/profile/deactivate", { body: { password } })),
  },

  // ============ GROUPS ============
  groups: {
    list: (query?: { page?: number; limit?: number }) =>
      unwrap(client.GET("/api/v1/groups", { params: { query } })),
    create: (input: { name: string; description?: string | null }) =>
      unwrap(client.POST("/api/v1/groups", { body: input })),
    getInvite: (inviteCode: string) =>
      unwrap(
        client.GET("/api/v1/groups/invites/{inviteCode}", { params: { path: { inviteCode } } }),
      ),
    join: (input: { inviteCode: string }) =>
      unwrap(client.POST("/api/v1/groups/join", { body: input })),
    get: (groupId: string) =>
      unwrap(client.GET("/api/v1/groups/{groupId}", { params: { path: { groupId } } })),
    update: (groupId: string, input: { name?: string; description?: string | null }) =>
      unwrap(
        client.PATCH("/api/v1/groups/{groupId}", { params: { path: { groupId } }, body: input }),
      ),
    deactivate: (groupId: string) =>
      unwrap(client.DELETE("/api/v1/groups/{groupId}", { params: { path: { groupId } } })),
    listMembers: (
      groupId: string,
      query?: { page?: number; limit?: number; status?: "ACTIVE" | "REMOVED" },
    ) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/members", { params: { path: { groupId }, query } }),
      ),
    changeRole: (groupId: string, userId: string, role: "ADMIN" | "MEMBER") =>
      unwrap(
        client.PATCH("/api/v1/groups/{groupId}/members/{userId}/role", {
          params: { path: { groupId, userId } },
          body: { role },
        }),
      ),
    removeMember: (groupId: string, userId: string) =>
      unwrap(
        client.DELETE("/api/v1/groups/{groupId}/members/{userId}", {
          params: { path: { groupId, userId } },
        }),
      ),
    leave: (groupId: string) =>
      unwrap(client.POST("/api/v1/groups/{groupId}/leave", { params: { path: { groupId } } })),
    restoreMember: (groupId: string, userId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/members/{userId}/restore", {
          params: { path: { groupId, userId } },
        }),
      ),
    transferOwner: (groupId: string, newOwnerId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/transfer-owner", {
          params: { path: { groupId } },
          body: { newOwnerId },
        }),
      ),
    regenerateInvite: (groupId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/regenerate-invite", {
          params: { path: { groupId } },
        }),
      ),
  },

  // ============ GAMES ============
  games: {
    list: (query?: { search?: string; platform?: Platform; page?: number; limit?: number }) =>
      unwrap(client.GET("/api/v1/games", { params: { query } })),
    create: (input: {
      title: string;
      platforms: Platform[];
      maxPlayers?: number | null;
      coverUrl?: string | null;
      description?: string | null;
    }) => unwrap(client.POST("/api/v1/games", { body: input })),
    get: (gameId: string) =>
      unwrap(client.GET("/api/v1/games/{gameId}", { params: { path: { gameId } } })),
    update: (
      gameId: string,
      input: Partial<{
        title: string;
        platforms: Platform[];
        maxPlayers: number | null;
        coverUrl: string | null;
        description: string | null;
      }>,
    ) =>
      unwrap(
        client.PATCH("/api/v1/games/{gameId}", {
          params: { path: { gameId } },
          body: input,
        }),
      ),
    deactivate: (gameId: string) =>
      unwrap(client.DELETE("/api/v1/games/{gameId}", { params: { path: { gameId } } })),
  },

  // ============ QUEUE ============
  queue: {
    list: (
      groupId: string,
      query?: {
        status?: QueueStatus;
        search?: string;
        platform?: Platform;
        page?: number;
        limit?: number;
        sort?: import("./api-types").QueueSort;
      },
    ) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/queue", {
          params: { path: { groupId }, query },
        }),
      ),
    create: (groupId: string, gameId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/queue", {
          params: { path: { groupId } },
          body: { gameId },
        }),
      ),
    get: (groupId: string, itemId: string) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/queue/{itemId}", {
          params: { path: { groupId, itemId } },
        }),
      ),
    cancel: (groupId: string, itemId: string) =>
      unwrap(
        client.DELETE("/api/v1/groups/{groupId}/queue/{itemId}", {
          params: { path: { groupId, itemId } },
        }),
      ),
  },

  gameSessions: {
    list: (groupId: string, page = 1) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/game-sessions", {
          params: { path: { groupId }, query: { page, limit: 20 } },
        }),
      ),
    create: (groupId: string, queueItemId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions", {
          params: { path: { groupId } },
          body: { queueItemId },
        }),
      ),
    start: (groupId: string, sessionId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions/{sessionId}/start", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    complete: (groupId: string, sessionId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions/{sessionId}/complete", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    cancel: (groupId: string, sessionId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions/{sessionId}/cancel", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    setParticipants: (groupId: string, sessionId: string, participantIds: string[]) =>
      unwrap(
        client.PUT("/api/v1/groups/{groupId}/game-sessions/{sessionId}/participants", {
          params: { path: { groupId, sessionId } },
          body: { participantIds },
        }),
      ),
    adjustParticipants: (
      groupId: string,
      sessionId: string,
      addIds: string[],
      removeIds: string[],
    ) =>
      unwrap(
        client.PATCH("/api/v1/groups/{groupId}/game-sessions/{sessionId}/participants", {
          params: { path: { groupId, sessionId } },
          body: { addIds, removeIds },
        }),
      ),
    setSelfEnrollment: (groupId: string, sessionId: string, enabled: boolean) =>
      unwrap(
        client.PATCH("/api/v1/groups/{groupId}/game-sessions/{sessionId}/self-enrollment", {
          params: { path: { groupId, sessionId } },
          body: { enabled },
        }),
      ),
    joinParticipants: (groupId: string, sessionId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions/{sessionId}/participants/me", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    leaveParticipants: (groupId: string, sessionId: string) =>
      unwrap(
        client.DELETE("/api/v1/groups/{groupId}/game-sessions/{sessionId}/participants/me", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    markReady: (groupId: string, sessionId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/game-sessions/{sessionId}/ready", {
          params: { path: { groupId, sessionId } },
        }),
      ),
    unmarkReady: (groupId: string, sessionId: string) =>
      unwrap(
        client.DELETE("/api/v1/groups/{groupId}/game-sessions/{sessionId}/ready", {
          params: { path: { groupId, sessionId } },
        }),
      ),
  },

  // ============ VOTING ROUNDS ============
  votingRounds: {
    list: (groupId: string, page = 1) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/voting-rounds", {
          params: { path: { groupId }, query: { page, limit: 5 } },
        }),
      ),
    start: (groupId: string, candidateIds: string[]) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/voting-rounds", {
          params: { path: { groupId } },
          body: { candidateIds },
        }),
      ),
    close: (groupId: string, roundId: string, winnerItemId?: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/voting-rounds/{roundId}/close", {
          params: { path: { groupId, roundId } },
          body: winnerItemId ? { winnerItemId } : {},
        }),
      ),
    cancel: (groupId: string, roundId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/voting-rounds/{roundId}/cancel", {
          params: { path: { groupId, roundId } },
        }),
      ),
  },

  // ============ VOTES ============
  votes: {
    create: (groupId: string, itemId: string) =>
      unwrap(
        client.POST("/api/v1/groups/{groupId}/queue/{itemId}/votes", {
          params: { path: { groupId, itemId } },
        }),
      ),
    removeOwn: (groupId: string, itemId: string) =>
      unwrap(
        client.DELETE("/api/v1/groups/{groupId}/queue/{itemId}/votes/me", {
          params: { path: { groupId, itemId } },
        }),
      ),
    list: (groupId: string, itemId: string, query?: { page?: number; limit?: number }) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/queue/{itemId}/votes", {
          params: { path: { groupId, itemId }, query },
        }),
      ),
  },

  // ============ HISTORY ============
  history: {
    list: (
      groupId: string,
      query?: {
        from?: string;
        to?: string;
        gameId?: string;
        participantId?: string;
        page?: number;
        limit?: number;
      },
    ) =>
      unwrap(
        client.GET("/api/v1/groups/{groupId}/history", {
          params: { path: { groupId }, query },
        }),
      ),
  },
};
