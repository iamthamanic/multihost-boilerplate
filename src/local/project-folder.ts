/**
 * Project folder I/O — manifest + database on disk (Tauri FS).
 * Location: src/local/project-folder.ts
 */

import {
  createManifest,
  DATABASE_FILENAME,
  MANIFEST_FILENAME,
  validateManifest,
  type ProjectManifest,
  type ProjectHostingMode,
} from "./project-manifest";
import { LocalDb } from "@/backend/local/LocalDb";
import { isDesktopShell } from "@/runtime/detect-runtime";

export interface ProjectFolderInfo {
  dirPath: string;
  manifest: ProjectManifest;
}

export interface CreateProjectOptions {
  workspaceRoot: string;
  projectId: string;
  title: string;
  hostingMode?: ProjectHostingMode;
}

function projectDir(workspaceRoot: string, projectId: string): string {
  return `${workspaceRoot.replace(/\/$/, "")}/projects/${projectId}`;
}

async function readTextFile(path: string): Promise<string> {
  const { readTextFile } = await import("@tauri-apps/plugin-fs");
  return readTextFile(path);
}

async function writeTextFile(path: string, contents: string): Promise<void> {
  const { writeTextFile, mkdir } = await import("@tauri-apps/plugin-fs");
  const parts = path.split("/");
  parts.pop();
  const dir = parts.join("/");
  if (dir) await mkdir(dir, { recursive: true });
  await writeTextFile(path, contents);
}

async function writeBinaryFile(path: string, data: Uint8Array): Promise<void> {
  const { writeFile, mkdir } = await import("@tauri-apps/plugin-fs");
  const parts = path.split("/");
  parts.pop();
  const dir = parts.join("/");
  if (dir) await mkdir(dir, { recursive: true });
  await writeFile(path, data);
}

async function readBinaryFile(path: string): Promise<Uint8Array> {
  const { readFile } = await import("@tauri-apps/plugin-fs");
  return readFile(path);
}

export async function openProjectFolder(
  dirPath: string,
): Promise<ProjectFolderInfo> {
  const raw = await readTextFile(`${dirPath}/${MANIFEST_FILENAME}`);
  const manifest = validateManifest(JSON.parse(raw));
  return { dirPath, manifest };
}

export async function createProjectFolder(
  options: CreateProjectOptions,
): Promise<ProjectFolderInfo> {
  if (!isDesktopShell()) {
    throw new Error("Local projects require the desktop app.");
  }
  const dirPath = projectDir(options.workspaceRoot, options.projectId);
  const manifest = createManifest({
    projectId: options.projectId,
    title: options.title,
    hostingMode: options.hostingMode,
  });
  await writeTextFile(
    `${dirPath}/${MANIFEST_FILENAME}`,
    JSON.stringify(manifest, null, 2),
  );
  const db = await LocalDb.openInMemory();
  const data = db.exportBytes();
  await writeBinaryFile(`${dirPath}/${DATABASE_FILENAME}`, data);
  await db.close();
  return { dirPath, manifest };
}

export async function readDatabaseBytes(dirPath: string): Promise<Uint8Array> {
  return readBinaryFile(`${dirPath}/${DATABASE_FILENAME}`);
}

export async function writeDatabaseBytes(
  dirPath: string,
  data: Uint8Array,
): Promise<void> {
  await writeBinaryFile(`${dirPath}/${DATABASE_FILENAME}`, data);
}

export async function writeManifest(
  dirPath: string,
  manifest: ProjectManifest,
): Promise<void> {
  await writeTextFile(
    `${dirPath}/${MANIFEST_FILENAME}`,
    JSON.stringify(manifest, null, 2),
  );
}

export interface ProjectAssetFile {
  relativePath: string;
  contentBase64: string;
}

async function listDirRecursive(
  baseDir: string,
  currentDir: string,
): Promise<string[]> {
  const { readDir } = await import("@tauri-apps/plugin-fs");
  const entries = await readDir(currentDir);
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = `${currentDir}/${entry.name}`;
    if (entry.isDirectory) {
      files.push(...(await listDirRecursive(baseDir, fullPath)));
    } else if (entry.isFile) {
      files.push(fullPath.slice(baseDir.length + 1));
    }
  }
  return files;
}

export async function readProjectAssets(
  dirPath: string,
): Promise<ProjectAssetFile[]> {
  const assetsDir = `${dirPath}/assets`;
  try {
    const { readDir } = await import("@tauri-apps/plugin-fs");
    await readDir(assetsDir);
  } catch {
    return [];
  }

  const relativePaths = await listDirRecursive(assetsDir, assetsDir);
  const result: ProjectAssetFile[] = [];
  for (const relativePath of relativePaths) {
    const bytes = await readBinaryFile(`${assetsDir}/${relativePath}`);
    result.push({
      relativePath,
      contentBase64: bytesToBase64(bytes),
    });
  }
  return result;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
