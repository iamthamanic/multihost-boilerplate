/**
 * Promote API facade.
 * Location: src/lib/api/promote-api.ts
 */

import { HttpPromoteService } from "@/backend/promote/PromoteService";
import type { LocalProjectContext } from "@/backend/local/LocalProjectContext";
import type { PromoteResult } from "@/backend/promote/PromoteService";
import type { PromoteProgressCallback } from "@/backend/promote/promote-progress";

const promoteService = new HttpPromoteService();

export function promoteProject(
  ctx: LocalProjectContext,
  onProgress?: PromoteProgressCallback,
): Promise<PromoteResult> {
  return promoteService.promoteLocalProject(ctx, onProgress);
}
