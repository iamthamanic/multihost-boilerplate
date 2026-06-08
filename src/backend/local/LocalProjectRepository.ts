/**
 * Project metadata repository backed by manifest.
 * Location: src/backend/local/LocalProjectRepository.ts
 */

import type { ProjectRecord, ProjectRepository } from "@/backend/AppBackend";
import type { LocalProjectContext } from "./LocalProjectContext";

export class LocalProjectRepository implements ProjectRepository {
  private readonly ctx: LocalProjectContext;

  constructor(ctx: LocalProjectContext) {
    this.ctx = ctx;
  }

  async getCurrent(): Promise<ProjectRecord | null> {
    const m = this.ctx.manifest;
    return {
      projectId: m.projectId,
      title: m.title,
      hostingMode: m.hostingMode,
      updatedAt: m.updatedAt,
    };
  }
}
