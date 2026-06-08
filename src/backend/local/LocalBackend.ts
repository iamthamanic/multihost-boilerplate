/**
 * LocalBackend — SQLite + filesystem for LOCAL / read-only LOCAL_ARCHIVED.
 * Location: src/backend/local/LocalBackend.ts
 */

import type { AppBackend } from "@/backend/AppBackend";
import type { AuthProvider } from "@/lib/auth/AuthProvider";
import { ArchiveReadOnlyError } from "@/errors/ArchiveReadOnlyError";
import { isArchiveManifest } from "@/local/project-manifest";
import { LocalItemRepository } from "./LocalItemRepository";
import { LocalProjectRepository } from "./LocalProjectRepository";
import type { LocalProjectContext } from "./LocalProjectContext";

function guardWritable(ctx: LocalProjectContext): void {
  if (isArchiveManifest(ctx.manifest)) {
    throw new ArchiveReadOnlyError(ctx.manifest.projectId);
  }
}

class ReadOnlyItemRepository extends LocalItemRepository {
  private readonly projectId: string;

  constructor(db: import("sql.js").Database, projectId: string) {
    super(db);
    this.projectId = projectId;
  }

  override async create(): Promise<never> {
    throw new ArchiveReadOnlyError(this.projectId);
  }

  override async update(): Promise<never> {
    throw new ArchiveReadOnlyError(this.projectId);
  }

  override async delete(): Promise<void> {
    throw new ArchiveReadOnlyError(this.projectId);
  }
}

export class LocalBackend implements AppBackend {
  readonly auth: AuthProvider;
  readonly projects: LocalProjectRepository;
  readonly items: LocalItemRepository;
  readonly localProject: LocalProjectContext;

  constructor(auth: AuthProvider, localProject: LocalProjectContext) {
    this.auth = auth;
    this.localProject = localProject;
    this.projects = new LocalProjectRepository(localProject);
    this.items = isArchiveManifest(localProject.manifest)
      ? new ReadOnlyItemRepository(localProject.db.db, localProject.projectId)
      : new LocalItemRepository(localProject.db.db);
  }

  assertWritable(): void {
    guardWritable(this.localProject);
  }
}
