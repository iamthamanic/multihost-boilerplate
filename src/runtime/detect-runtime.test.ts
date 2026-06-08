/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { detectRuntime, isDesktopShell } from "./detect-runtime";

describe("detect-runtime", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    delete (window as Window & { __TAURI__?: unknown }).__TAURI__;
  });

  it("detects browser as cloud by default", () => {
    expect(isDesktopShell()).toBe(false);
    expect(detectRuntime().profile).toBe("cloud");
  });

  it("detects Tauri as local", () => {
    (window as Window & { __TAURI__?: unknown }).__TAURI__ = {};
    expect(isDesktopShell()).toBe(true);
    expect(detectRuntime().profile).toBe("local");
  });

  it("respects VITE_MULTIHOST_RUNTIME=cloud", () => {
    vi.stubEnv("VITE_MULTIHOST_RUNTIME", "cloud");
    expect(detectRuntime().profile).toBe("cloud");
  });
});
