import { beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchByRuntime, getRuntimeProfile, setBackendRuntimeProfile } from "./runtime-dispatch";

vi.mock("@/runtime/detect-runtime", () => ({
  detectRuntime: vi.fn(() => ({
    profile: "cloud",
    isDesktop: false,
    isBrowser: true,
    isMobile: false,
  })),
  isDesktopShell: vi.fn(() => false),
}));

describe("runtime-dispatch", () => {
  beforeEach(() => {
    setBackendRuntimeProfile(null);
    vi.clearAllMocks();
  });

  it("uses backend runtime profile when set", () => {
    setBackendRuntimeProfile("local");
    expect(getRuntimeProfile()).toBe("local");
  });

  it("dispatches to cloud in browser cloud profile", async () => {
    setBackendRuntimeProfile("cloud");
    const result = await dispatchByRuntime(
      async () => "cloud",
      async () => "local",
    );
    expect(result).toBe("cloud");
  });
});
