/**
 * Capability registry — gate cloud/hybrid/local features before API calls.
 * Location: src/capabilities/registry.ts
 */

import {
  DomainAccessError,
  hasOpenLocalProject,
} from "@/lib/api-adapter/domain-access";
import { isLocalProfile } from "@/lib/api-adapter/runtime-dispatch";
import { canUseCloudSession } from "@/lib/auth/cloud-session";
import { isDesktopShell } from "@/runtime/detect-runtime";
import type { ProjectHostingMode } from "@/local/project-manifest";

export type CapabilityKind =
  | "LOCAL_ALWAYS"
  | "LOCAL_WHEN_PROJECT_OPEN"
  | "CLOUD_SESSION"
  | "CLOUD_PROJECT"
  | "CLOUD_PROMOTE"
  | "AI_LOCAL"
  | "AI_BYOK"
  | "AI_MANAGED";

export type CapabilityId =
  | "domain.crud.items"
  | "domain.crud.projects"
  | "cloud.open_project"
  | "cloud.promote"
  | "ai.local"
  | "ai.byok"
  | "ai.managed";

export interface CapabilityEntry {
  id: CapabilityId;
  kind: CapabilityKind;
  label: string;
}

export interface CapabilityContext {
  hostingMode?: ProjectHostingMode;
}

export const CAPABILITY_REGISTRY: readonly CapabilityEntry[] = [
  {
    id: "domain.crud.items",
    kind: "LOCAL_WHEN_PROJECT_OPEN",
    label: "Items CRUD (local project)",
  },
  {
    id: "domain.crud.projects",
    kind: "LOCAL_WHEN_PROJECT_OPEN",
    label: "Projects workspace",
  },
  {
    id: "cloud.open_project",
    kind: "CLOUD_PROJECT",
    label: "Open cloud project",
  },
  {
    id: "cloud.promote",
    kind: "CLOUD_PROMOTE",
    label: "Promote local to cloud (Model A)",
  },
  { id: "ai.local", kind: "AI_LOCAL", label: "Local AI model" },
  { id: "ai.byok", kind: "AI_BYOK", label: "Bring your own API key" },
  { id: "ai.managed", kind: "AI_MANAGED", label: "Managed cloud AI" },
] as const;

const BY_ID = new Map(CAPABILITY_REGISTRY.map((e) => [e.id, e]));

export class CapabilityDeniedError extends Error {
  readonly code = "CAPABILITY_DENIED" as const;
  readonly capabilityId: CapabilityId;

  constructor(capabilityId: CapabilityId, message: string) {
    super(message);
    this.name = "CapabilityDeniedError";
    this.capabilityId = capabilityId;
  }
}

export function getCapabilityEntry(id: CapabilityId): CapabilityEntry {
  const entry = BY_ID.get(id);
  if (!entry) throw new Error(`Unknown capability: ${id}`);
  return entry;
}

export function getCapabilityKind(id: CapabilityId): CapabilityKind {
  return getCapabilityEntry(id).kind;
}

export async function requireCapability(
  id: CapabilityId,
  ctx: CapabilityContext = {},
): Promise<void> {
  const kind = getCapabilityKind(id);

  switch (kind) {
    case "LOCAL_ALWAYS":
    case "AI_LOCAL":
    case "AI_BYOK":
      return;
    case "LOCAL_WHEN_PROJECT_OPEN":
      if (isLocalProfile() && isDesktopShell() && !hasOpenLocalProject()) {
        throw new CapabilityDeniedError(
          id,
          "Open a local project first.",
        );
      }
      return;
    case "CLOUD_SESSION":
    case "AI_MANAGED":
      if (!(await canUseCloudSession())) {
        throw new DomainAccessError();
      }
      return;
    case "CLOUD_PROJECT":
      if (!(await canUseCloudSession())) {
        throw new DomainAccessError();
      }
      if (ctx.hostingMode !== "CLOUD") {
        throw new CapabilityDeniedError(
          id,
          "This feature requires a CLOUD project.",
        );
      }
      return;
    case "CLOUD_PROMOTE":
      if (!(await canUseCloudSession())) {
        throw new DomainAccessError();
      }
      if (ctx.hostingMode && ctx.hostingMode !== "LOCAL") {
        throw new CapabilityDeniedError(
          id,
          "Only LOCAL projects can be promoted to cloud.",
        );
      }
      return;
    default: {
      const _exhaustive: never = kind;
      throw new Error(`Unhandled capability kind: ${String(_exhaustive)}`);
    }
  }
}
