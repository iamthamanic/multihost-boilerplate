/**
 * Demo home — workspace, project, items CRUD, cloud auth, promote.
 * Location: src/pages/HomePage.tsx
 */

import { ArchiveBanner } from "@/components/ArchiveBanner";
import { CloudLoginForm } from "@/components/CloudLoginForm";
import { CloudProjectList } from "@/components/CloudProjectList";
import { ItemForm } from "@/components/ItemForm";
import { ItemList } from "@/components/ItemList";
import { ProjectBadge } from "@/components/ProjectBadge";
import { PromotePanel } from "@/components/PromotePanel";
import { WorkspaceProjectList } from "@/components/WorkspaceProjectList";
import { useItems } from "@/hooks/useItems";
import {
  useIsDesktopLocal,
  useLocalProject,
} from "@/hooks/useLocalProject";
import { useOnlineGate } from "@/hooks/useOnlineGate";
import { useRuntime } from "@/runtime/runtime-provider";
import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";

export function HomePage() {
  const runtime = useRuntime();
  const isDesktopLocal = useIsDesktopLocal();
  const { canEditCloud } = useOnlineGate();
  const {
    project,
    workspaceRoot,
    openDevProject,
    openArchiveDemo,
    createDesktopProject,
    pickWorkspace,
  } = useLocalProject();
  const { items, isLoading, createItem, deleteItem, isReadOnly, isCloud } =
    useItems();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-2xl font-bold">Multihost Boilerplate</h1>
        <p className="text-sm opacity-70">
          Profil: <span className="font-mono">{runtime.profile}</span>
          {runtime.isDesktop ? " · Desktop" : " · Browser"}
          {isCloudApiConfigured() ? " · Cloud API" : ""}
          {isCloud && !canEditCloud ? " · Offline" : ""}
        </p>
      </header>

      {isCloudApiConfigured() ? (
        <section className="card bg-base-100 shadow-md">
          <div className="card-body gap-3">
            <h2 className="card-title text-lg">Cloud-Session</h2>
            <CloudLoginForm />
          </div>
        </section>
      ) : null}

      {isCloudApiConfigured() ? <CloudProjectList /> : null}

      <section className="card bg-base-100 shadow-md">
        <div className="card-body gap-3">
          <h2 className="card-title text-lg">Workspace</h2>
          {isDesktopLocal ? (
            <>
              <p className="text-sm">
                Workspace: {workspaceRoot ?? "— nicht gewählt —"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => void pickWorkspace()}
                >
                  Workspace wählen
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!workspaceRoot}
                  onClick={() => void createDesktopProject("Mein Projekt")}
                >
                  Projekt erstellen
                </button>
              </div>
              <WorkspaceProjectList />
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void openDevProject()}
            >
              Dev-Projekt öffnen (In-Memory)
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-xs self-start"
            onClick={() => void openArchiveDemo()}
          >
            Archiv-Demo laden
          </button>
        </div>
      </section>

      {project ? (
        <section className="flex flex-col gap-4">
          <ProjectBadge
            title={project.manifest.title}
            hostingMode={project.manifest.hostingMode}
          />
          <ArchiveBanner manifest={project.manifest} />
          <PromotePanel />
          {isCloud ? (
            <p className="text-sm opacity-70">
              Cloud-Projekt — Änderungen via API + Realtime
              {canEditCloud ? " (online)" : " (offline, schreibgeschützt)"}.
            </p>
          ) : null}
          <ItemForm
            disabled={isReadOnly}
            onSubmit={async (input) => {
              await createItem(input);
            }}
          />
          {isLoading ? (
            <span className="loading loading-spinner loading-md" />
          ) : (
            <ItemList
              items={items}
              readOnly={isReadOnly}
              onDelete={isReadOnly ? undefined : (id) => deleteItem(id)}
            />
          )}
        </section>
      ) : null}
    </main>
  );
}
