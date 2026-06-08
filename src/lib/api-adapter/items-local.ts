/**
 * Local item operations via LocalBackend.
 * Location: src/lib/api-adapter/items-local.ts
 */

import type { ItemInput, ItemRecord } from "@/backend/AppBackend";
import { requireLocalBackend } from "./runtime-dispatch";

export async function localListItems(projectId: string): Promise<ItemRecord[]> {
  const backend = requireLocalBackend(projectId);
  return backend.items.list();
}

export async function localCreateItem(
  projectId: string,
  input: ItemInput,
): Promise<ItemRecord> {
  const backend = requireLocalBackend(projectId);
  backend.assertWritable();
  const item = await backend.items.create(input);
  await backend.localProject.persist();
  return item;
}

export async function localUpdateItem(
  projectId: string,
  id: string,
  input: Partial<ItemInput>,
): Promise<ItemRecord> {
  const backend = requireLocalBackend(projectId);
  backend.assertWritable();
  const item = await backend.items.update(id, input);
  await backend.localProject.persist();
  return item;
}

export async function localDeleteItem(
  projectId: string,
  id: string,
): Promise<void> {
  const backend = requireLocalBackend(projectId);
  backend.assertWritable();
  await backend.items.delete(id);
  await backend.localProject.persist();
}
