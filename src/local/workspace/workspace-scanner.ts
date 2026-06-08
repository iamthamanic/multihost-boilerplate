/**
 * Scans workspace for existing project.json manifests.
 * Location: src/local/workspace/workspace-scanner.ts
 */

import {
  openProjectFolder,
  type ProjectFolderInfo,
} from "@/local/project-folder";
import { isDesktopShell } from "@/runtime/detect-runtime";

export async function scanWorkspaceProjects(
  workspaceRoot: string,
): Promise<ProjectFolderInfo[]> {
  if (!isDesktopShell()) return [];

  const projectsDir = `${workspaceRoot.replace(/\/$/, "")}/projects`;
  const { readDir } = await import("@tauri-apps/plugin-fs");
  let entries;
  try {
    entries = await readDir(projectsDir);
  } catch {
    return [];
  }

  const results: ProjectFolderInfo[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory) continue;
    const dirPath = `${projectsDir}/${entry.name}`;
    try {
      const info = await openProjectFolder(dirPath);
      results.push(info);
    } catch {
      /* skip invalid folders */
    }
  }

  return results.sort((a, b) =>
    b.manifest.updatedAt.localeCompare(a.manifest.updatedAt),
  );
}
