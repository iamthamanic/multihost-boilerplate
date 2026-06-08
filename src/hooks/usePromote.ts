/**
 * Model A promote hook — capability gate + facade.
 * Location: src/hooks/usePromote.ts
 */

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { requireCapability } from "@/capabilities/registry";
import { promoteProject } from "@/lib/api/promote-api";
import type { PromoteProgress } from "@/backend/promote/promote-progress";
import { useLocalProject } from "./useLocalProject";

export function usePromote() {
  const { project, openCloudProject } = useLocalProject();
  const [progress, setProgress] = useState<PromoteProgress | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("No project open.");
      await requireCapability("cloud.promote", {
        hostingMode: project.manifest.hostingMode,
      });
      setProgress({ phase: "collect", percent: 0 });
      return promoteProject(project, setProgress);
    },
    onSuccess: async (result) => {
      setProgress(null);
      await openCloudProject(result.cloudManifest);
    },
    onError: () => {
      setProgress(null);
    },
  });

  const canPromote =
    project?.manifest.hostingMode === "LOCAL" && !mutation.isPending;

  return {
    promote: mutation.mutateAsync,
    isPromoting: mutation.isPending,
    error: mutation.error,
    canPromote,
    progress,
  };
}
