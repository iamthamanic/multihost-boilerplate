/**
 * Project role authorization helpers (owner > editor > viewer).
 * Location: server/middleware/authz.ts
 */

import type { CloudTransport, ProjectRole } from "../transport/types.js";
import { TransportAuthError } from "../transport/memory/MemoryTransport.js";

const ROLE_RANK: Record<ProjectRole, number> = {
  owner: 3,
  editor: 2,
  viewer: 1,
};

export async function requireUserId(
  transport: CloudTransport,
  accessToken: string,
): Promise<string> {
  const userId = await transport.resolveUserId(accessToken);
  if (!userId) throw new TransportAuthError("Unauthorized");
  return userId;
}

export async function requireProjectRole(
  transport: CloudTransport,
  accessToken: string,
  projectId: string,
  minimum: ProjectRole,
): Promise<ProjectRole> {
  const role = await transport.getProjectRole(accessToken, projectId);
  if (!role || ROLE_RANK[role] < ROLE_RANK[minimum]) {
    throw new TransportAuthError("Forbidden");
  }
  return role;
}

export function canWriteItems(role: ProjectRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK.editor;
}

export function canPromote(role: ProjectRole): boolean {
  return role === "owner";
}
