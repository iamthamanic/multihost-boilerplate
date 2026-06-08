/**
 * Shell-based runtime dispatch (Axis 1) — complements placement-router.
 * Location: src/lib/api-adapter/runtime-dispatch.ts
 */

import { getBackendInstance } from "@/backend/backend-instance";
import type { AppBackend } from "@/backend/AppBackend";
import type { LocalBackend } from "@/backend/local/LocalBackend";
import { detectRuntime, isDesktopShell } from "@/runtime/detect-runtime";
import type { RuntimeProfile } from "@/runtime/runtime-profile";
let backendRuntimeProfile: RuntimeProfile | null = null;

export function setBackendRuntimeProfile(profile: RuntimeProfile | null): void {
  backendRuntimeProfile = profile;
}

export function getBackendRuntimeProfile(): RuntimeProfile | null {
  return backendRuntimeProfile;
}

export function getRuntimeProfile(): RuntimeProfile {
  if (backendRuntimeProfile) return backendRuntimeProfile;
  if (typeof window !== "undefined") {
    const w = window as Window & { __MULTIHOST_RUNTIME__?: { profile: RuntimeProfile } };
    if (w.__MULTIHOST_RUNTIME__?.profile) return w.__MULTIHOST_RUNTIME__.profile;
  }
  return detectRuntime().profile;
}

export function isLocalProfile(): boolean {
  return getRuntimeProfile() === "local";
}

export function getActiveBackend(): AppBackend | null {
  return getBackendInstance();
}

export function requireLocalBackend(expectedProjectId?: string): LocalBackend {
  const backend = getActiveBackend();
  if (!backend || !isLocalProfile()) {
    throw new Error("Local backend is not available.");
  }
  if (!("localProject" in backend)) {
    throw new Error("Open a local project first.");
  }
  const local = backend as LocalBackend;
  if (expectedProjectId && local.localProject.projectId !== expectedProjectId) {
    throw new Error("Open project does not match requested project id.");
  }
  return local;
}

export async function dispatchByRuntime<T>(
  cloud: () => Promise<T>,
  local: () => Promise<T>,
): Promise<T> {
  if (isLocalProfile() && isDesktopShell()) {
    return local();
  }
  return cloud();
}
