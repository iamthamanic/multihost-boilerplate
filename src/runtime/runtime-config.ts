/**
 * Runtime configuration snapshot for the active shell.
 * Location: src/runtime/runtime-config.ts
 */

import type { RuntimeProfile } from "./runtime-profile";

export interface RuntimeConfig {
  profile: RuntimeProfile;
  isDesktop: boolean;
  isBrowser: boolean;
  isMobile: boolean;
  cloudApiBaseUrl?: string;
  selfHostedEndpoint?: string;
}
