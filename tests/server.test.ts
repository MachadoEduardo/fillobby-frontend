import { afterEach, describe, expect, it, vi } from "vitest";
import server from "../src/server";

describe("API proxy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("forwards the API response and keeps the refresh cookie on the frontend origin", async () => {
    const upstream = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe("http://localhost:3000/api/v1/auth/refresh");
      return new Response('{"success":true,"data":{"message":"ok"}}', {
        headers: {
          "content-type": "application/json",
          "set-cookie": "fillobby.refresh=secret; HttpOnly; SameSite=Lax",
          "content-encoding": "gzip",
          "content-length": "999",
        },
      });
    });
    vi.stubGlobal("fetch", upstream);

    const response = await server.fetch(
      new Request("http://localhost:5173/api/v1/auth/refresh", { method: "POST" }),
      {},
      {},
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("fillobby.refresh=secret");
    expect(response.headers.get("content-encoding")).toBeNull();
    expect(response.headers.get("content-length")).toBeNull();
    expect((await response.json()).data.message).toBe("ok");
  });

  async function forwardedHeaders(headers: Record<string, string>) {
    const upstream = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(),
    );
    vi.stubGlobal("fetch", upstream);
    await server.fetch(
      new Request("http://localhost:5173/api/v1/auth/login", { method: "POST", headers }),
      {},
      {},
    );
    return new Headers(upstream.mock.calls[0][1]?.headers);
  }

  it("identifies the client to the API with the shared secret", async () => {
    vi.stubEnv("PROXY_SECRET", "shared-secret");

    const headers = await forwardedHeaders({ "x-real-ip": "203.0.113.9" });

    expect(headers.get("x-fillobby-client-ip")).toBe("203.0.113.9");
    expect(headers.get("x-fillobby-proxy-secret")).toBe("shared-secret");
  });

  it("discards client identification headers sent by the browser", async () => {
    vi.stubEnv("PROXY_SECRET", "");

    const headers = await forwardedHeaders({
      "x-real-ip": "203.0.113.9",
      "x-fillobby-client-ip": "198.51.100.1",
      "x-fillobby-proxy-secret": "guess",
    });

    expect(headers.has("x-fillobby-client-ip")).toBe(false);
    expect(headers.has("x-fillobby-proxy-secret")).toBe(false);
  });
});
