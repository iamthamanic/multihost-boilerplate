/**
 * Auth factory — LocalNoAuth without cloud API; HttpAuthProvider when configured.
 * Location: src/lib/auth/createAuthFactory.ts
 */

import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";
import type { RuntimeConfig } from "@/runtime/runtime-config";
import type { AuthProvider } from "./AuthProvider";
import { HttpAuthProvider } from "./HttpAuthProvider";
import { LocalNoAuthProvider } from "./LocalNoAuthProvider";

let httpAuthSingleton: HttpAuthProvider | null = null;

export function createAuthFactory(runtime: RuntimeConfig): AuthProvider {
  void runtime;
  if (isCloudApiConfigured()) {
    if (!httpAuthSingleton) {
      httpAuthSingleton = new HttpAuthProvider();
    }
    return httpAuthSingleton;
  }
  return new LocalNoAuthProvider();
}
