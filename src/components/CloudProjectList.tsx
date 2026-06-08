/**
 * Cloud project list — team-first workflow + open existing cloud projects.
 * Location: src/components/CloudProjectList.tsx
 */

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCloudProjects } from "@/hooks/useCloudProjects";
import { useOnlineGate } from "@/hooks/useOnlineGate";
import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";

export function CloudProjectList() {
  const { session } = useAuth();
  const { canEditCloud } = useOnlineGate();
  const {
    projects,
    isLoading,
    openProject,
    createAndOpen,
    isCreating,
  } = useCloudProjects();
  const [title, setTitle] = useState("Team-Projekt");

  if (!isCloudApiConfigured()) return null;

  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body gap-3">
        <h2 className="card-title text-lg">Cloud-Projekte</h2>
        {!session?.accessToken ? (
          <p className="text-sm text-warning">Cloud-Session erforderlich.</p>
        ) : null}
        {!canEditCloud ? (
          <p className="text-sm text-warning">
            Offline — CLOUD-Bearbeitung blockiert.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            className="input input-bordered input-sm flex-1 min-w-[12rem]"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={!session?.accessToken || !canEditCloud}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={
              !session?.accessToken || !canEditCloud || isCreating || !title.trim()
            }
            onClick={() => void createAndOpen(title.trim())}
          >
            {isCreating ? "Erstelle…" : "Cloud-Projekt erstellen"}
          </button>
        </div>
        {isLoading ? (
          <span className="loading loading-spinner loading-sm" />
        ) : projects.length === 0 ? (
          <p className="text-sm opacity-70">Keine Cloud-Projekte.</p>
        ) : (
          <ul className="menu rounded-box border border-base-300 bg-base-100 p-0">
            {projects.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  className="flex justify-between"
                  onClick={() => void openProject(project)}
                >
                  <span>{project.title}</span>
                  <span className="text-xs opacity-50 font-mono">
                    {project.id.slice(0, 8)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
