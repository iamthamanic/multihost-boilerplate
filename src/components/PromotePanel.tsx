/**
 * Model A promote UI — LOCAL → CLOUD + archive local copy.
 * Location: src/components/PromotePanel.tsx
 */

import { useAuth } from "@/hooks/useAuth";
import { usePromote } from "@/hooks/usePromote";
import { useProjectManifest } from "@/hooks/useLocalProject";
import { PROMOTE_PHASE_LABELS } from "@/backend/promote/promote-progress";
import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";

export function PromotePanel() {
  const manifest = useProjectManifest();
  const { session } = useAuth();
  const { promote, isPromoting, error, canPromote, progress } = usePromote();

  if (!isCloudApiConfigured() || manifest?.hostingMode !== "LOCAL") {
    return null;
  }

  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm">
      <div className="card-body gap-2">
        <h3 className="card-title text-base">Cloud / Team aktivieren</h3>
        <p className="text-sm opacity-70">
          Model A: manifest + data.sqlite + assets hochladen → Cloud wird Truth,
          lokale Kopie wird schreibgeschütztes Archiv.
        </p>
        {!session?.accessToken ? (
          <p className="text-sm text-warning">Zuerst Cloud-Session anmelden.</p>
        ) : null}
        {error ? (
          <p className="text-sm text-error">
            {error instanceof Error ? error.message : "Promote fehlgeschlagen"}
          </p>
        ) : null}
        {progress ? (
          <div className="flex flex-col gap-1">
            <progress
              className="progress progress-accent w-full"
              value={progress.percent}
              max={100}
            />
            <p className="text-xs opacity-70">
              {PROMOTE_PHASE_LABELS[progress.phase]} ({progress.percent}%)
            </p>
          </div>
        ) : null}
        <button
          type="button"
          className="btn btn-accent btn-sm self-start"
          disabled={!canPromote || !session?.accessToken || isPromoting}
          onClick={() => void promote()}
        >
          {isPromoting ? "Upload läuft…" : "Cloud / Team aktivieren"}
        </button>
      </div>
    </div>
  );
}
