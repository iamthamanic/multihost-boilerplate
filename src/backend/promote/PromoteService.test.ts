import { beforeEach, describe, expect, it, vi } from "vitest";
import { createManifest } from "@/local/project-manifest";
import { LocalProjectContext } from "@/backend/local/LocalProjectContext";
import { HttpPromoteService } from "./PromoteService";

vi.mock("@/lib/api-adapter/cloud-fetch", () => ({
  cloudFetch: vi.fn(),
}));

vi.mock("@/local/project-folder", () => ({
  writeManifest: vi.fn(async () => {}),
}));

describe("HttpPromoteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("promotes LOCAL project with bundle and returns cloud + archive manifests", async () => {
    const { cloudFetch } = await import("@/lib/api-adapter/cloud-fetch");
    vi.mocked(cloudFetch).mockResolvedValueOnce({
      cloudProjectId: "00000000-0000-4000-8000-000000000099",
      title: "Test",
      idempotent: false,
    });

    const manifest = createManifest({
      projectId: "00000000-0000-4000-8000-000000000040",
      title: "Test",
      hostingMode: "LOCAL",
    });
    const ctx = await LocalProjectContext.openInMemory(manifest);
    const service = new HttpPromoteService();
    const result = await service.promoteLocalProject(ctx);

    expect(result.cloudProjectId).toBe(
      "00000000-0000-4000-8000-000000000099",
    );
    expect(result.archivedManifest.hostingMode).toBe("LOCAL_ARCHIVED");
    expect(result.cloudManifest.hostingMode).toBe("CLOUD");

    const call = vi.mocked(cloudFetch).mock.calls[0];
    expect(call?.[0]).toBe("/v1/projects/promote");
    const body = call?.[1]?.body as { bundle?: { databaseBase64?: string } };
    expect(body.bundle?.databaseBase64).toBeTruthy();
  });

  it("keeps LOCAL manifest when server fails", async () => {
    const { cloudFetch } = await import("@/lib/api-adapter/cloud-fetch");
    vi.mocked(cloudFetch).mockRejectedValueOnce(new Error("Server error"));

    const manifest = createManifest({
      projectId: "00000000-0000-4000-8000-000000000042",
      title: "Rollback",
      hostingMode: "LOCAL",
    });
    const ctx = await LocalProjectContext.openInMemory(manifest);
    const service = new HttpPromoteService();

    await expect(service.promoteLocalProject(ctx)).rejects.toThrow(
      "Server error",
    );
    expect(ctx.manifest.hostingMode).toBe("LOCAL");
  });

  it("rejects non-LOCAL projects", async () => {
    const manifest = createManifest({
      projectId: "00000000-0000-4000-8000-000000000041",
      title: "Archive",
      hostingMode: "LOCAL_ARCHIVED",
    });
    const ctx = await LocalProjectContext.openInMemory(manifest);
    const service = new HttpPromoteService();
    await expect(service.promoteLocalProject(ctx)).rejects.toThrow(
      "Only LOCAL projects can be promoted",
    );
  });
});
