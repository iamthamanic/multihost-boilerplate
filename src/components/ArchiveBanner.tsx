/**
 * Banner for LOCAL_ARCHIVED projects — read-only UX.
 * Location: src/components/ArchiveBanner.tsx
 */

import type { ProjectManifest } from "@/local/project-manifest";
import { isArchiveManifest } from "@/local/project-manifest";

interface ArchiveBannerProps {
  manifest: ProjectManifest | null;
}

export function ArchiveBanner({ manifest }: ArchiveBannerProps) {
  if (!manifest || !isArchiveManifest(manifest)) return null;

  return (
    <div className="alert alert-warning shadow-sm" role="status">
      <span>
        Archiv — nur lesen. Öffne das Cloud-Projekt zum Bearbeiten.
        {manifest.archiveOfCloudId
          ? ` (Cloud-ID: ${manifest.archiveOfCloudId})`
          : null}
      </span>
    </div>
  );
}
