import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CapabilityDeniedError,
  requireCapability,
} from "./registry";

vi.mock("@/lib/auth/cloud-session", () => ({
  canUseCloudSession: vi.fn(async () => false),
}));

vi.mock("@/lib/api-adapter/domain-access", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-adapter/domain-access")>();
  return {
    ...actual,
    hasOpenLocalProject: vi.fn(() => false),
  };
});

vi.mock("@/lib/api-adapter/runtime-dispatch", () => ({
  isLocalProfile: vi.fn(() => true),
}));

vi.mock("@/runtime/detect-runtime", () => ({
  isDesktopShell: vi.fn(() => true),
}));

describe("capabilities registry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies CLOUD_PROMOTE without cloud session", async () => {
    await expect(
      requireCapability("cloud.promote", { hostingMode: "LOCAL" }),
    ).rejects.toMatchObject({ name: "DomainAccessError" });
  });

  it("denies LOCAL_WHEN_PROJECT_OPEN without open project", async () => {
    await expect(requireCapability("domain.crud.items")).rejects.toBeInstanceOf(
      CapabilityDeniedError,
    );
  });

  it("allows LOCAL_ALWAYS capabilities", async () => {
    await expect(requireCapability("ai.local")).resolves.toBeUndefined();
  });
});
