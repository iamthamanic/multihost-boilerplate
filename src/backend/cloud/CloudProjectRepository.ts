/**
 * Cloud project metadata repository.
 * Location: src/backend/cloud/CloudProjectRepository.ts
 */

import type { ProjectRecord, ProjectRepository } from "@/backend/AppBackend";
import type { ProjectManifest } from "@/local/project-manifest";

export class CloudProjectRepository implements ProjectRepository {
  private readonly manifest: ProjectManifest;

  constructor(manifest: ProjectManifest) {
    this.manifest = manifest;
  }

  async getCurrent(): Promise<ProjectRecord | null> {
    return {
      projectId: this.manifest.cloudProjectId ?? this.manifest.projectId,
      title: this.manifest.title,
      hostingMode: this.manifest.hostingMode,
      updatedAt: this.manifest.updatedAt,
    };
  }
}
