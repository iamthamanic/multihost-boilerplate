/**
 * Items feature hook — capability gates + domain facade + cloud realtime.
 * Location: src/hooks/useItems.ts
 */

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requireCapability } from "@/capabilities/registry";
import { getBackendInstance } from "@/backend/backend-instance";
import type { CloudLiveBackend } from "@/backend/AppBackend";
import { addItem, getItems, patchItem, removeItem } from "@/lib/api/items-api";
import type { ItemInput } from "@/lib/api/items-api";
import { setCloudEditGate } from "@/lib/api-adapter/items-adapter";
import { useOnlineGate } from "./useOnlineGate";
import { useProjectManifest } from "./useLocalProject";

function isCloudBackend(backend: object | null): backend is CloudLiveBackend {
  return (
    backend !== null &&
    "subscribe" in backend &&
    typeof backend.subscribe === "function"
  );
}

export function useItems() {
  const manifest = useProjectManifest();
  const queryClient = useQueryClient();
  const { canEditCloud } = useOnlineGate();

  useEffect(() => {
    setCloudEditGate(canEditCloud);
  }, [canEditCloud]);

  const query = useQuery({
    queryKey: ["items", manifest?.projectId, manifest?.cloudProjectId],
    enabled: Boolean(manifest),
    queryFn: async () => {
      if (!manifest) return [];
      await requireCapability("domain.crud.items", {
        hostingMode: manifest.hostingMode,
      });
      if (manifest.hostingMode === "CLOUD") {
        await requireCapability("cloud.open_project", {
          hostingMode: manifest.hostingMode,
        });
      }
      return getItems(manifest);
    },
  });

  useEffect(() => {
    if (!manifest || manifest.hostingMode !== "CLOUD" || !manifest.cloudProjectId) {
      return;
    }
    const backend = getBackendInstance();
    if (!isCloudBackend(backend)) return;

    return backend.subscribe(manifest.cloudProjectId, () => {
      void queryClient.invalidateQueries({ queryKey: ["items"] });
    });
  }, [manifest, queryClient]);

  const createMutation = useMutation({
    mutationFn: async (input: ItemInput) => {
      if (!manifest) throw new Error("No project open");
      await requireCapability("domain.crud.items", {
        hostingMode: manifest.hostingMode,
      });
      return addItem(manifest, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: Partial<ItemInput>;
    }) => {
      if (!manifest) throw new Error("No project open");
      await requireCapability("domain.crud.items", {
        hostingMode: manifest.hostingMode,
      });
      return patchItem(manifest, id, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!manifest) throw new Error("No project open");
      await requireCapability("domain.crud.items", {
        hostingMode: manifest.hostingMode,
      });
      return removeItem(manifest, id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });

  return {
    manifest,
    items: query.data ?? [],
    isLoading: query.isLoading,
    createItem: createMutation.mutateAsync,
    updateItem: updateMutation.mutateAsync,
    deleteItem: deleteMutation.mutateAsync,
    isReadOnly:
      manifest?.hostingMode === "LOCAL_ARCHIVED" ||
      (manifest?.hostingMode === "CLOUD" && !canEditCloud),
    isCloud: manifest?.hostingMode === "CLOUD",
    canEditCloud,
  };
}
