/**
 * CloudLiveBackend — server truth + SSE realtime for CLOUD projects.
 * Location: src/backend/cloud/CloudLiveBackend.ts
 */

import type {
  CloudLiveBackend as CloudLiveBackendContract,
  ProjectRealtimeEvent,
} from "@/backend/AppBackend";
import type { AuthProvider } from "@/lib/auth/AuthProvider";
import type { ProjectManifest } from "@/local/project-manifest";
import { CloudItemRepository } from "./CloudItemRepository";
import { CloudProjectRepository } from "./CloudProjectRepository";
import { subscribeProjectEvents } from "./realtime-client";

export class CloudLiveBackend implements CloudLiveBackendContract {
  readonly auth: AuthProvider;
  readonly projects: CloudProjectRepository;
  readonly items: CloudItemRepository;
  readonly cloudManifest: ProjectManifest;

  constructor(auth: AuthProvider, manifest: ProjectManifest) {
    if (!manifest.cloudProjectId) {
      throw new Error("CLOUD project requires cloudProjectId.");
    }
    this.auth = auth;
    this.cloudManifest = manifest;
    this.projects = new CloudProjectRepository(manifest);
    this.items = new CloudItemRepository(manifest.cloudProjectId);
  }

  subscribe(
    cloudProjectId: string,
    onEvent: (event: ProjectRealtimeEvent) => void,
  ): () => void {
    let cancelled = false;
    let unsubscribe = () => {};

    void this.auth.getAccessToken().then((token) => {
      if (cancelled || !token) return;
      unsubscribe = subscribeProjectEvents(cloudProjectId, token, onEvent);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }
}
