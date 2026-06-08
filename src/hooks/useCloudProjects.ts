/**
 * Cloud project list + team-first create hook.
 * Location: src/hooks/useCloudProjects.ts
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cloudFetch } from "@/lib/api-adapter/cloud-fetch";
import { createManifest } from "@/local/project-manifest";
import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";
import { useAuth } from "./useAuth";
import { useLocalProject } from "./useLocalProject";

export interface CloudProjectSummary {
  id: string;
  title: string;
  createdAt: string;
}

export function useCloudProjects() {
  const { session } = useAuth();
  const { openCloudProject } = useLocalProject();
  const queryClient = useQueryClient();
  const enabled = isCloudApiConfigured() && Boolean(session?.accessToken);

  const query = useQuery({
    queryKey: ["cloud-projects", session?.userId],
    enabled,
    queryFn: () => cloudFetch<CloudProjectSummary[]>("/v1/projects"),
  });

  const createMutation = useMutation({
    mutationFn: async (title: string) => {
      const result = await cloudFetch<{ cloudProjectId: string }>(
        "/v1/projects",
        { method: "POST", body: { title } },
      );
      return result;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cloud-projects"] });
    },
  });

  const openProject = async (summary: CloudProjectSummary) => {
    const manifest = createManifest({
      projectId: crypto.randomUUID(),
      title: summary.title,
      hostingMode: "CLOUD",
    });
    manifest.cloudProjectId = summary.id;
    await openCloudProject(manifest);
  };

  const createAndOpen = async (title: string) => {
    const { cloudProjectId } = await createMutation.mutateAsync(title);
    await openProject({
      id: cloudProjectId,
      title,
      createdAt: new Date().toISOString(),
    });
  };

  return {
    projects: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    createAndOpen,
    openProject,
    isCreating: createMutation.isPending,
  };
}
