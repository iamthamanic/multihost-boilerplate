/**
 * Cloud item repository — HTTP via items-cloud adapter.
 * Location: src/backend/cloud/CloudItemRepository.ts
 */

import type { ItemInput, ItemRecord, ItemRepository } from "@/backend/AppBackend";
import {
  cloudCreateItem,
  cloudDeleteItem,
  cloudListItems,
  cloudUpdateItem,
} from "@/lib/api-adapter/items-cloud";

export class CloudItemRepository implements ItemRepository {
  private readonly cloudProjectId: string;

  constructor(cloudProjectId: string) {
    this.cloudProjectId = cloudProjectId;
  }

  list(): Promise<ItemRecord[]> {
    return cloudListItems(this.cloudProjectId);
  }

  getById(id: string): Promise<ItemRecord | null> {
    return this.list().then((items) => items.find((i) => i.id === id) ?? null);
  }

  create(input: ItemInput): Promise<ItemRecord> {
    return cloudCreateItem(this.cloudProjectId, input);
  }

  update(id: string, input: Partial<ItemInput>): Promise<ItemRecord> {
    return cloudUpdateItem(this.cloudProjectId, id, input);
  }

  delete(id: string): Promise<void> {
    return cloudDeleteItem(this.cloudProjectId, id);
  }
}
