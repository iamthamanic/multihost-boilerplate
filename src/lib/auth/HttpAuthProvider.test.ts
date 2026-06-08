import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/cloud/cloud-config", () => ({
  getCloudApiBaseUrl: () => "http://cloud.test",
}));

const storage = new Map<string, string>();

describe("HttpAuthProvider", () => {
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    });
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("signs in and persists token", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: "tok_abc",
          userId: "user-1",
          email: "a@b.c",
        }),
        { status: 200 },
      ),
    );

    const { HttpAuthProvider } = await import("./HttpAuthProvider");
    const auth = new HttpAuthProvider();
    const session = await auth.signIn("a@b.c", "secret");

    expect(session.accessToken).toBe("tok_abc");
    expect(await auth.hasActiveSession()).toBe(true);
    expect(storage.get("multihost.cloudToken")).toBe("tok_abc");
  });
});
