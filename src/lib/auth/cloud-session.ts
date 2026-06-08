/**
 * Cloud session helpers — Axis 2 independent of project hosting.
 * Location: src/lib/auth/cloud-session.ts
 */

import { getAuthClient } from "./getAuthClient";

export async function canUseCloudSession(): Promise<boolean> {
  const auth = getAuthClient();
  return auth.hasActiveSession();
}
