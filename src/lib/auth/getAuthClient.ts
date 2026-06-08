/**
 * Singleton auth client accessor.
 * Location: src/lib/auth/getAuthClient.ts
 */

import type { RuntimeConfig } from "@/runtime/runtime-config";
import { detectRuntime } from "@/runtime/detect-runtime";
import type { AuthProvider } from "./AuthProvider";
import { createAuthFactory } from "./createAuthFactory";

let authClient: AuthProvider | null = null;
let runtimeSnapshot: RuntimeConfig | null = null;

export function setAuthRuntime(runtime: RuntimeConfig): void {
  runtimeSnapshot = runtime;
  authClient = createAuthFactory(runtime);
}

export function resetAuthClient(): void {
  authClient = null;
  runtimeSnapshot = null;
}

export function getAuthClient(): AuthProvider {
  if (!authClient) {
    const runtime = runtimeSnapshot ?? detectRuntime();
    authClient = createAuthFactory(runtime);
  }
  return authClient;
}
