import { afterEach, describe, expect, it, vi } from "vitest";
import server from "./server";

describe("API proxy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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
});
