/**
 * Model A promote — LOCAL → CLOUD upload + LOCAL_ARCHIVED (blueprint §4.1).
 * Location: src/backend/promote/PromoteService.ts
 */

import type { LocalProjectContext } from "@/backend/local/LocalProjectContext";
import { cloudFetch } from "@/lib/api-adapter/cloud-fetch";
import {
  createManifest,
  type ProjectManifest,
} from "@/local/project-manifest";
import { writeManifest } from "@/local/project-folder";
import { PromoteBundleCollector } from "./PromoteBundleCollector";
import type {
  PromoteProgressCallback,
} from "./promote-progress";

export interface PromoteResult {
  cloudProjectId: string;
  archivedManifest: ProjectManifest;
  cloudManifest: ProjectManifest;
}

export interface PromoteService {
  promoteLocalProject(
    ctx: LocalProjectContext,
    onProgress?: PromoteProgressCallback,
  ): Promise<PromoteResult>;
}

interface PromoteApiResponse {
  cloudProjectId: string;
  title: string;
  idempotent?: boolean;
}

export class HttpPromoteService implements PromoteService {
  private readonly collector = new PromoteBundleCollector();

  async promoteLocalProject(
    ctx: LocalProjectContext,
    onProgress?: PromoteProgressCallback,
  ): Promise<PromoteResult> {
    const manifest = ctx.manifest;

    if (manifest.hostingMode !== "LOCAL") {
      throw new Error("Only LOCAL projects can be promoted.");
    }

    onProgress?.({ phase: "collect", percent: 10 });
    const bundle = await this.collector.collect(ctx);
    onProgress?.({ phase: "collect", percent: 25 });

    onProgress?.({ phase: "upload", percent: 40 });
    const response = await cloudFetch<PromoteApiResponse>("/v1/projects/promote", {
      method: "POST",
      body: {
        localProjectId: manifest.projectId,
        title: manifest.title,
        bundle,
        idempotencyKey: manifest.projectId,
      },
    });
    onProgress?.({ phase: "commit", percent: 85 });

    const promotedAt = new Date().toISOString();
    const cloudProjectId = response.cloudProjectId;

    const archivedManifest: ProjectManifest = {
      ...manifest,
      hostingMode: "LOCAL_ARCHIVED",
      archiveOfCloudId: cloudProjectId,
      promotedToCloudAt: promotedAt,
      updatedAt: promotedAt,
    };

    const cloudManifest = createManifest({
      projectId: manifest.projectId,
      title: manifest.title,
      hostingMode: "CLOUD",
    });
    cloudManifest.cloudProjectId = cloudProjectId;
    cloudManifest.promotedToCloudAt = promotedAt;

    onProgress?.({ phase: "archive", percent: 95 });
    if (!ctx.dirPath.startsWith("memory://")) {
      await writeManifest(ctx.dirPath, archivedManifest);
    }
    ctx.manifest = archivedManifest;
    onProgress?.({ phase: "archive", percent: 100 });

    return { cloudProjectId, archivedManifest, cloudManifest };
  }
}

/** @deprecated Use HttpPromoteService */
export class StubPromoteService implements PromoteService {
  async promoteLocalProject(): Promise<PromoteResult> {
    throw new Error("Cloud API not configured — use HttpPromoteService.");
  }
}
