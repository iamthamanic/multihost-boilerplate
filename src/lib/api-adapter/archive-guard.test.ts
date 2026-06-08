import { describe, expect, it } from "vitest";
import { ArchiveReadOnlyError } from "@/errors/ArchiveReadOnlyError";
import { createManifest } from "@/local/project-manifest";
import { dispatchByPlacement } from "./placement-router";

describe("archive guard", () => {
  it("throws ArchiveReadOnlyError on write for LOCAL_ARCHIVED", async () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000010",
      title: "Archive",
      hostingMode: "LOCAL_ARCHIVED",
    });

    await expect(
      dispatchByPlacement(
        m,
        async () => "should-not-run",
        async () => "cloud",
      ),
    ).rejects.toBeInstanceOf(ArchiveReadOnlyError);
  });
});
