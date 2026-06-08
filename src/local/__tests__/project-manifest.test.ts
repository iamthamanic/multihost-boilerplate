import { describe, expect, it } from "vitest";
import {
  createManifest,
  validateManifest,
  ManifestValidationError,
} from "../project-manifest";

describe("project-manifest", () => {
  it("defaults hostingMode to LOCAL", () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000020",
      title: "Test",
    });
    expect(m.hostingMode).toBe("LOCAL");
    expect(m.format).toBe("multihost-project");
  });

  it("validates a correct manifest", () => {
    const m = createManifest({
      projectId: "00000000-0000-4000-8000-000000000021",
      title: "Valid",
    });
    expect(validateManifest(m).projectId).toBe(m.projectId);
  });

  it("rejects invalid manifest", () => {
    expect(() => validateManifest({ foo: "bar" })).toThrow(
      ManifestValidationError,
    );
  });
});
