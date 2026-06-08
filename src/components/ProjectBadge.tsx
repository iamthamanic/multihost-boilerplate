/**
 * Displays project title and hostingMode badge.
 * Location: src/components/ProjectBadge.tsx
 */

import type { ProjectHostingMode } from "@/local/project-manifest";

const MODE_LABEL: Record<ProjectHostingMode, string> = {
  LOCAL: "Lokal",
  CLOUD: "Cloud",
  LOCAL_ARCHIVED: "Archiv",
};

const MODE_CLASS: Record<ProjectHostingMode, string> = {
  LOCAL: "badge-primary",
  CLOUD: "badge-secondary",
  LOCAL_ARCHIVED: "badge-warning",
};

interface ProjectBadgeProps {
  title: string;
  hostingMode: ProjectHostingMode;
}

export function ProjectBadge({ title, hostingMode }: ProjectBadgeProps) {
  return (
    <div className="flex items-center gap-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <span className={`badge ${MODE_CLASS[hostingMode]}`}>
        {MODE_LABEL[hostingMode]}
      </span>
    </div>
  );
}
