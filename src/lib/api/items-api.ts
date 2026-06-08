/**
 * Items domain facade — stable API for UI (import only from here).
 * Location: src/lib/api/items-api.ts
 */

import type { ItemInput, ItemRecord } from "@/backend/AppBackend";
import type { ProjectManifest } from "@/local/project-manifest";
import {
  createItem,
  deleteItem,
  listItems,
  updateItem,
} from "@/lib/api-adapter/items-adapter";

export type { ItemInput, ItemRecord };

export function getItems(manifest: ProjectManifest): Promise<ItemRecord[]> {
  return listItems(manifest);
}

export function addItem(
  manifest: ProjectManifest,
  input: ItemInput,
): Promise<ItemRecord> {
  return createItem(manifest, input);
}

export function patchItem(
  manifest: ProjectManifest,
  id: string,
  input: Partial<ItemInput>,
): Promise<ItemRecord> {
  return updateItem(manifest, id, input);
}

export function removeItem(
  manifest: ProjectManifest,
  id: string,
): Promise<void> {
  return deleteItem(manifest, id);
}
