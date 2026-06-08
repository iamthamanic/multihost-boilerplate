/**
 * Cloud item HTTP operations (OpenAPI v1).
 * Location: src/lib/api-adapter/items-cloud.ts
 */

import type { ItemInput, ItemRecord } from "@/backend/AppBackend";
import { cloudFetch } from "./cloud-fetch";

export function cloudListItems(cloudProjectId: string): Promise<ItemRecord[]> {
  return cloudFetch<ItemRecord[]>(`/v1/projects/${cloudProjectId}/items`);
}

export function cloudCreateItem(
  cloudProjectId: string,
  input: ItemInput,
): Promise<ItemRecord> {
  return cloudFetch<ItemRecord>(`/v1/projects/${cloudProjectId}/items`, {
    method: "POST",
    body: input,
  });
}

export function cloudUpdateItem(
  cloudProjectId: string,
  id: string,
  input: Partial<ItemInput>,
): Promise<ItemRecord> {
  return cloudFetch<ItemRecord>(
    `/v1/projects/${cloudProjectId}/items/${id}`,
    { method: "PATCH", body: input },
  );
}

export function cloudDeleteItem(
  cloudProjectId: string,
  id: string,
): Promise<void> {
  return cloudFetch<void>(`/v1/projects/${cloudProjectId}/items/${id}`, {
    method: "DELETE",
  });
}
