/**
 * Lists local projects found in the workspace scanner.
 * Location: src/components/WorkspaceProjectList.tsx
 */

import { useCallback, useEffect, useState } from "react";
import type { ProjectFolderInfo } from "@/local/project-folder";
import { useLocalProject } from "@/hooks/useLocalProject";

function WorkspaceProjectListInner({
  listWorkspaceProjects,
  openProjectByPath,
}: {
  listWorkspaceProjects: () => Promise<ProjectFolderInfo[]>;
  openProjectByPath: (dirPath: string) => Promise<void>;
}) {
  const [projects, setProjects] = useState<ProjectFolderInfo[] | null>(null);

  const loadProjects = useCallback(() => {
    setProjects(null);
    void listWorkspaceProjects().then((data) => {
      setProjects(data);
    });
  }, [listWorkspaceProjects]);

  useEffect(() => {
    let cancelled = false;
    void listWorkspaceProjects().then((data) => {
      if (!cancelled) setProjects(data);
    });
    return () => {
      cancelled = true;
    };
  }, [listWorkspaceProjects]);

  const loading = projects === null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Projekte im Workspace</h3>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={loadProjects}
        >
          Aktualisieren
        </button>
      </div>
      {loading ? (
        <span className="loading loading-spinner loading-sm" />
      ) : projects.length === 0 ? (
        <p className="text-sm opacity-70">Keine Projekte gefunden.</p>
      ) : (
        <ul className="menu rounded-box border border-base-300 bg-base-100 p-0">
          {projects.map((entry) => (
            <li key={entry.manifest.projectId}>
              <button
                type="button"
                className="flex justify-between"
                onClick={() => void openProjectByPath(entry.dirPath)}
              >
                <span>{entry.manifest.title}</span>
                <span className="badge badge-sm badge-outline">
                  {entry.manifest.hostingMode}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WorkspaceProjectList() {
  const { workspaceRoot, listWorkspaceProjects, openProjectByPath } =
    useLocalProject();

  if (!workspaceRoot) return null;

  return (
    <WorkspaceProjectListInner
      key={workspaceRoot}
      listWorkspaceProjects={listWorkspaceProjects}
      openProjectByPath={openProjectByPath}
    />
  );
}
