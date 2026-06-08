import { describe, expect, it } from "vitest";
import { createManifest } from "@/local/project-manifest";
import {
  CloudOfflineError,
  dispatchByPlacement,
  routeProjectBackend,
} from "./placement-router";

describe("routeProjectBackend", () => {
  it("routes LOCAL to local_rw", () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000001",
      title: "Local",
      hostingMode: "LOCAL",
    });
    expect(routeProjectBackend(m)).toBe("local_rw");
  });

  it("routes LOCAL_ARCHIVED to local_ro", () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000002",
      title: "Archive",
      hostingMode: "LOCAL_ARCHIVED",
    });
    expect(routeProjectBackend(m)).toBe("local_ro");
  });

  it("routes CLOUD to cloud_live", () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000003",
      title: "Cloud",
      hostingMode: "CLOUD",
    });
    expect(routeProjectBackend(m)).toBe("cloud_live");
  });
});

describe("dispatchByPlacement", () => {
  it("calls local for LOCAL", async () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000004",
      title: "Local",
    });
    const result = await dispatchByPlacement(
      m,
      async () => "local",
      async () => "cloud",
    );
    expect(result).toBe("local");
  });

  it("calls cloud for CLOUD", async () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000005",
      title: "Cloud",
      hostingMode: "CLOUD",
    });
    const result = await dispatchByPlacement(
      m,
      async () => "local",
      async () => "cloud",
    );
    expect(result).toBe("cloud");
  });

  it("allows read on LOCAL_ARCHIVED", async () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000006",
      title: "Archive",
      hostingMode: "LOCAL_ARCHIVED",
    });
    const result = await dispatchByPlacement(
      m,
      async () => "read-ok",
      async () => "cloud",
      "read",
    );
    expect(result).toBe("read-ok");
  });

  it("blocks cloud writes when offline", async () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000007",
      title: "Cloud",
      hostingMode: "CLOUD",
    });
    await expect(
      dispatchByPlacement(
        m,
        async () => "local",
        async () => "cloud",
        "write",
        false,
      ),
    ).rejects.toBeInstanceOf(CloudOfflineError);
  });
});
