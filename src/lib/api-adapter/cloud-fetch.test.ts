import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/cloud/cloud-config", () => ({
  getCloudApiBaseUrl: () => "http://cloud.test",
}));

vi.mock("@/lib/auth/getAuthClient", () => ({
  getAuthClient: () => ({
    getAccessToken: vi.fn(async () => "test-token"),
  }),
}));

describe("cloudFetch", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends bearer token and parses JSON", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: "1", title: "A" }]), { status: 200 }),
    );

    const { cloudFetch } = await import("./cloud-fetch");
    const result = await cloudFetch<unknown[]>("/v1/projects/x/items");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://cloud.test/v1/projects/x/items",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      }),
    );
    expect(result).toEqual([{ id: "1", title: "A" }]);
  });

  it("throws CloudFetchError on failure", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(new Response("nope", { status: 401 }));

    const { cloudFetch, CloudFetchError } = await import("./cloud-fetch");
    await expect(cloudFetch("/v1/auth/session")).rejects.toBeInstanceOf(
      CloudFetchError,
    );
  });
});
