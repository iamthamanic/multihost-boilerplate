/**
 * Local project session context.
 * Location: src/hooks/useLocalProject.tsx
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { LocalProjectContext } from "@/backend/local/LocalProjectContext";
import { createManifest, type ProjectManifest } from "@/local/project-manifest";
import { isDesktopShell } from "@/runtime/detect-runtime";
import { useRuntime } from "@/runtime/runtime-provider";
import {
  getStoredWorkspaceRoot,
  setStoredWorkspaceRoot,
} from "@/local/workspace/workspace-store";
import type { ProjectFolderInfo } from "@/local/project-folder";
import { scanWorkspaceProjects } from "@/local/workspace/workspace-scanner";
import {
  pickWorkspaceFolder,
  registerWorkspaceScope,
} from "@/local/workspace/workspace-tauri";

interface LocalProjectContextValue {
  project: LocalProjectContext | null;
  workspaceRoot: string | null;
  openDevProject: (title?: string) => Promise<void>;
  openArchiveDemo: () => Promise<void>;
  openCloudProject: (manifest: ProjectManifest) => Promise<void>;
  createDesktopProject: (title: string) => Promise<void>;
  listWorkspaceProjects: () => Promise<ProjectFolderInfo[]>;
  openProjectByPath: (dirPath: string) => Promise<void>;
  pickWorkspace: () => Promise<void>;
  closeProject: () => Promise<void>;
}

const Ctx = createContext<LocalProjectContextValue | null>(null);

export function LocalProjectProvider({ children }: { children: ReactNode }) {
  const runtime = useRuntime();
  const [project, setProject] = useState<LocalProjectContext | null>(null);
  const [workspaceRoot, setWorkspaceRoot] = useState<string | null>(() =>
    getStoredWorkspaceRoot(),
  );

  const closeProject = useCallback(async () => {
    if (project) await project.close();
    setProject(null);
  }, [project]);

  const openDevProject = useCallback(
    async (title = "Dev Project") => {
      if (runtime.profile !== "local") return;
      await closeProject();
      const manifest = createManifest({
        projectId: crypto.randomUUID(),
        title,
        hostingMode: "LOCAL",
      });
      const ctx = await LocalProjectContext.openInMemory(manifest);
      setProject(ctx);
    },
    [runtime.profile, closeProject],
  );

  const pickWorkspace = useCallback(async () => {
    const path = await pickWorkspaceFolder();
    setStoredWorkspaceRoot(path);
    setWorkspaceRoot(path);
    await registerWorkspaceScope(path);
  }, []);

  const openArchiveDemo = useCallback(async () => {
    await closeProject();
    const manifest = createManifest({
      projectId: crypto.randomUUID(),
      title: "Archive Demo",
      hostingMode: "LOCAL_ARCHIVED",
    });
    manifest.archiveOfCloudId = crypto.randomUUID();
    const ctx = await LocalProjectContext.openInMemory(manifest);
    setProject(ctx);
  }, [closeProject]);

  const openCloudProject = useCallback(
    async (manifest: ProjectManifest) => {
      await closeProject();
      const ctx = await LocalProjectContext.openInMemory(manifest);
      setProject(ctx);
    },
    [closeProject],
  );

  const createDesktopProject = useCallback(
    async (title: string) => {
      if (!workspaceRoot) throw new Error("Choose a workspace folder first.");
      await closeProject();
      const ctx = await LocalProjectContext.create({
        workspaceRoot,
        projectId: crypto.randomUUID(),
        title,
      });
      setProject(ctx);
    },
    [workspaceRoot, closeProject],
  );

  const listWorkspaceProjects = useCallback(async () => {
    if (!workspaceRoot) return [];
    return scanWorkspaceProjects(workspaceRoot);
  }, [workspaceRoot]);

  const openProjectByPath = useCallback(
    async (dirPath: string) => {
      await closeProject();
      const ctx = await LocalProjectContext.open(dirPath);
      setProject(ctx);
    },
    [closeProject],
  );

  const value = useMemo(
    () => ({
      project,
      workspaceRoot,
      openDevProject,
      openArchiveDemo,
      openCloudProject,
      createDesktopProject,
      listWorkspaceProjects,
      openProjectByPath,
      pickWorkspace,
      closeProject,
    }),
    [
      project,
      workspaceRoot,
      openDevProject,
      openArchiveDemo,
      openCloudProject,
      createDesktopProject,
      listWorkspaceProjects,
      openProjectByPath,
      pickWorkspace,
      closeProject,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocalProject(): LocalProjectContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLocalProject requires LocalProjectProvider");
  return ctx;
}

export function useProjectManifest() {
  const { project } = useLocalProject();
  return project?.manifest ?? null;
}

export function useIsDesktopLocal(): boolean {
  const runtime = useRuntime();
  return runtime.profile === "local" && isDesktopShell();
}
