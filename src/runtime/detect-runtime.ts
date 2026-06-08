/**
 * Shell detection and default runtime profile.
 * Location: src/runtime/detect-runtime.ts
 */

import type { RuntimeConfig } from "./runtime-config";
import type { RuntimeProfile } from "./runtime-profile";

interface WindowWithTauri extends Window {
  __TAURI__?: unknown;
  __TAURI_IPC__?: unknown;
  __TAURI_INTERNALS__?: unknown;
}

/** True when running inside a Tauri desktop shell. */
export function isDesktopShell(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as WindowWithTauri;
  return (
    w.__TAURI__ !== undefined ||
    w.__TAURI_IPC__ !== undefined ||
    w.__TAURI_INTERNALS__ !== undefined
  );
}

function buildRuntimeConfig(
  profile: RuntimeProfile,
  overrides: Partial<RuntimeConfig> = {},
): RuntimeConfig {
  const desktop = isDesktopShell();
  return {
    profile,
    isDesktop: desktop,
    isBrowser: !desktop,
    isMobile: false,
    cloudApiBaseUrl: import.meta.env.VITE_CLOUD_API_BASE_URL?.trim() || undefined,
    ...overrides,
  };
}

/**
 * Detect runtime at app start.
 * Priority: VITE_MULTIHOST_RUNTIME override → desktop=local → browser=cloud
 */
export function detectRuntime(): RuntimeConfig {
  const explicit = import.meta.env.VITE_MULTIHOST_RUNTIME;

  if (explicit === "local") {
    if (isDesktopShell()) return buildRuntimeConfig("local");
    if (
      import.meta.env.DEV &&
      import.meta.env.VITE_MULTIHOST_ALLOW_BROWSER_LOCAL === "1"
    ) {
      return buildRuntimeConfig("local", { isDesktop: false, isBrowser: true });
    }
  }

  if (explicit === "selfHosted") {
    return buildRuntimeConfig("selfHosted", {
      selfHostedEndpoint: import.meta.env.VITE_CLOUD_API_BASE_URL?.trim(),
    });
  }

  if (explicit === "cloud") {
    return buildRuntimeConfig("cloud");
  }

  return isDesktopShell()
    ? buildRuntimeConfig("local")
    : buildRuntimeConfig("cloud");
}
