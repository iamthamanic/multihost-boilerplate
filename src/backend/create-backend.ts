/**
 * Backend factory — wires auth + placement backends.
 * Location: src/backend/create-backend.ts
 */

import type { RuntimeConfig } from "@/runtime/runtime-config";
import type { AppBackend } from "./AppBackend";
import { CloudLiveBackend } from "./cloud/CloudLiveBackend";
import { createAuthFactory } from "@/lib/auth/createAuthFactory";
import { LocalBackend } from "./local/LocalBackend";
import { LocalBackendNotReady } from "./local/LocalBackendNotReady";
import type { LocalProjectContext } from "./local/LocalProjectContext";

export function createBackend(
  runtime: RuntimeConfig,
  localProject?: LocalProjectContext | null,
): AppBackend {
  const auth = createAuthFactory(runtime);

  if (localProject?.manifest.hostingMode === "CLOUD") {
    return new CloudLiveBackend(auth, localProject.manifest);
  }

  if (runtime.profile === "local") {
    if (localProject) {
      return new LocalBackend(auth, localProject);
    }
    return new LocalBackendNotReady(auth);
  }

  if (localProject) {
    return new CloudLiveBackend(auth, localProject.manifest);
  }

  return new LocalBackendNotReady(auth);
}
