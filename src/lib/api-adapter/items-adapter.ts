/**
 * Items placement adapter — manifest routing + local/cloud dispatch.
 * Location: src/lib/api-adapter/items-adapter.ts
 */

import type { ItemInput, ItemRecord } from "@/backend/AppBackend";
import type { ProjectManifest } from "@/local/project-manifest";
import {
  cloudCreateItem,
  cloudDeleteItem,
  cloudListItems,
  cloudUpdateItem,
} from "./items-cloud";
import {
  localCreateItem,
  localDeleteItem,
  localListItems,
  localUpdateItem,
} from "./items-local";
import { dispatchByPlacement } from "./placement-router";

let cloudEditGate = true;

export function setCloudEditGate(canEdit: boolean): void {
  cloudEditGate = canEdit;
}

export async function listItems(
  manifest: ProjectManifest,
): Promise<ItemRecord[]> {
  return dispatchByPlacement(
    manifest,
    () => localListItems(manifest.projectId),
    () => cloudListItems(manifest.cloudProjectId!),
    "read",
    cloudEditGate,
  );
}

export async function createItem(
  manifest: ProjectManifest,
  input: ItemInput,
): Promise<ItemRecord> {
  return dispatchByPlacement(
    manifest,
    () => localCreateItem(manifest.projectId, input),
    () => cloudCreateItem(manifest.cloudProjectId!, input),
    "write",
    cloudEditGate,
  );
}

export async function updateItem(
  manifest: ProjectManifest,
  id: string,
  input: Partial<ItemInput>,
): Promise<ItemRecord> {
  return dispatchByPlacement(
    manifest,
    () => localUpdateItem(manifest.projectId, id, input),
    () => cloudUpdateItem(manifest.cloudProjectId!, id, input),
    "write",
    cloudEditGate,
  );
}

export async function deleteItem(
  manifest: ProjectManifest,
  id: string,
): Promise<void> {
  return dispatchByPlacement(
    manifest,
    () => localDeleteItem(manifest.projectId, id),
    () => cloudDeleteItem(manifest.cloudProjectId!, id),
    "write",
    cloudEditGate,
  );
}
