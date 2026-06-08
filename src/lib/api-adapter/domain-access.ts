/**
 * Domain access gates — open project + cloud session checks.
 * Location: src/lib/api-adapter/domain-access.ts
 */

import { getBackendInstance } from "@/backend/backend-instance";
import type { LocalBackend } from "@/backend/local/LocalBackend";
import { canUseCloudSession } from "@/lib/auth/cloud-session";
import { getAuthClient } from "@/lib/auth/getAuthClient";
import { isDesktopShell } from "@/runtime/detect-runtime";
import { isLocalProfile } from "./runtime-dispatch";

export class DomainAccessError extends Error {
  readonly code = "DOMAIN_ACCESS_DENIED" as const;

  constructor(message = "Cloud session required.") {
    super(message);
    this.name = "DomainAccessError";
  }
}

export function hasOpenLocalProject(): boolean {
  const backend = getBackendInstance();
  return Boolean(backend && "localProject" in backend);
}

export function getOpenLocalProjectId(): string | null {
  const backend = getBackendInstance();
  if (backend && "localProject" in backend) {
    return (backend as LocalBackend).localProject.projectId;
  }
  return null;
}

export function usesCloudHttpForDomain(): boolean {
  return !(isLocalProfile() && isDesktopShell() && hasOpenLocalProject());
}

export async function requireCloudAuthToken(): Promise<string> {
  if (!(await canUseCloudSession())) {
    throw new DomainAccessError();
  }
  const token = await getAuthClient().getAccessToken();
  if (!token) {
    throw new DomainAccessError("Cloud auth token missing.");
  }
  return token;
}
