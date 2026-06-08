/**
 * Global backend singleton for non-React adapters.
 * Location: src/backend/backend-instance.ts
 */

import type { AppBackend } from "./AppBackend";

let instance: AppBackend | null = null;

export function setBackendInstance(backend: AppBackend | null): void {
  instance = backend;
}

export function getBackendInstance(): AppBackend | null {
  return instance;
}
