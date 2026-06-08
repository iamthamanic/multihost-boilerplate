/**
 * Open local project — manifest + SQLite (Axis 3 LOCAL / LOCAL_ARCHIVED).
 * Location: src/backend/local/LocalProjectContext.ts
 */

import {
  createProjectFolder,
  openProjectFolder,
  readDatabaseBytes,
  writeDatabaseBytes,
  writeManifest,
  type CreateProjectOptions,
  type ProjectFolderInfo,
} from "@/local/project-folder";
import type { ProjectManifest } from "@/local/project-manifest";
import { isDesktopShell } from "@/runtime/detect-runtime";
import { LocalDb } from "./LocalDb";

export class LocalProjectContext {
  readonly dirPath: string;
  manifest: ProjectManifest;
  readonly db: LocalDb;

  private constructor(
    dirPath: string,
    manifest: ProjectManifest,
    db: LocalDb,
  ) {
    this.dirPath = dirPath;
    this.manifest = manifest;
    this.db = db;
  }

  get projectId(): string {
    return this.manifest.projectId;
  }

  static async open(dirPath: string): Promise<LocalProjectContext> {
    if (!isDesktopShell()) {
      throw new Error("Local projects require the desktop app.");
    }
    const info = await openProjectFolder(dirPath);
    const bytes = await readDatabaseBytes(info.dirPath);
    const db = await LocalDb.openFromBytes(bytes, async (data) => {
      await writeDatabaseBytes(info.dirPath, data);
    });
    return new LocalProjectContext(info.dirPath, info.manifest, db);
  }

  static async create(
    options: CreateProjectOptions,
  ): Promise<LocalProjectContext> {
    const info = await createProjectFolder(options);
    const bytes = await readDatabaseBytes(info.dirPath);
    const db = await LocalDb.openFromBytes(bytes, async (data) => {
      await writeDatabaseBytes(info.dirPath, data);
    });
    return new LocalProjectContext(info.dirPath, info.manifest, db);
  }

  /** Dev-only: in-memory project for browser local mode. */
  static async openInMemory(
    manifest: ProjectManifest,
  ): Promise<LocalProjectContext> {
    const db = await LocalDb.openInMemory();
    return new LocalProjectContext(`memory://${manifest.projectId}`, manifest, db);
  }

  async persist(): Promise<void> {
    this.manifest.updatedAt = new Date().toISOString();
    await this.db.persist();
    if (!this.dirPath.startsWith("memory://")) {
      await writeManifest(this.dirPath, this.manifest);
    }
  }

  async close(): Promise<void> {
    await this.db.close();
  }

  toFolderInfo(): ProjectFolderInfo {
    return { dirPath: this.dirPath, manifest: this.manifest };
  }
}
