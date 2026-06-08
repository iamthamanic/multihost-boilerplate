/**
 * Placement router — routes by manifest.hostingMode (Axis 3).
 * Location: src/lib/api-adapter/placement-router.ts
 */

import { ArchiveReadOnlyError } from "@/errors/ArchiveReadOnlyError";
import type { ProjectManifest } from "@/local/project-manifest";

export type BackendRoute = "local_rw" | "local_ro" | "cloud_live";

export type PlacementWriteMode = "read" | "write";

export function routeProjectBackend(manifest: ProjectManifest): BackendRoute {
  switch (manifest.hostingMode) {
    case "LOCAL":
      return "local_rw";
    case "LOCAL_ARCHIVED":
      return "local_ro";
    case "CLOUD":
      return "cloud_live";
    default: {
      const _exhaustive: never = manifest.hostingMode;
      throw new Error(`Unknown hosting mode: ${String(_exhaustive)}`);
    }
  }
}

export class CloudOfflineError extends Error {
  constructor() {
    super("Cloud editing requires an online connection.");
    this.name = "CloudOfflineError";
  }
}

export function assertWritablePlacement(
  manifest: ProjectManifest,
  mode: PlacementWriteMode = "write",
  canEditCloud = true,
): void {
  if (mode === "read") return;
  if (routeProjectBackend(manifest) === "local_ro") {
    throw new ArchiveReadOnlyError(manifest.projectId);
  }
  if (manifest.hostingMode === "CLOUD" && !canEditCloud) {
    throw new CloudOfflineError();
  }
}

export async function dispatchByPlacement<T>(
  manifest: ProjectManifest,
  local: () => Promise<T>,
  cloud: () => Promise<T>,
  mode: PlacementWriteMode = "write",
  canEditCloud = true,
): Promise<T> {
  const route = routeProjectBackend(manifest);
  if (mode === "write" && route === "local_ro") {
    throw new ArchiveReadOnlyError(manifest.projectId);
  }
  if (mode === "write" && route === "cloud_live" && !canEditCloud) {
    throw new CloudOfflineError();
  }
  if (route === "local_rw" || route === "local_ro") {
    return local();
  }
  return cloud();
}
