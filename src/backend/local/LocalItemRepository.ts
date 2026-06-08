/**
 * SQLite item repository for local projects.
 * Location: src/backend/local/LocalItemRepository.ts
 */

import type { Database } from "sql.js";
import type {
  ItemInput,
  ItemRecord,
  ItemRepository,
} from "@/backend/AppBackend";

function rowToItem(columns: string[], values: unknown[]): ItemRecord {
  const row: Record<string, unknown> = {};
  columns.forEach((col, i) => {
    row[col] = values[i];
  });
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body ?? ""),
    updatedAt: String(row.updated_at),
  };
}

export class LocalItemRepository implements ItemRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async list(): Promise<ItemRecord[]> {
    const result = this.db.exec(
      "SELECT id, title, body, updated_at FROM items ORDER BY updated_at DESC",
    );
    if (!result[0]) return [];
    const { columns, values } = result[0];
    const cols = columns as string[];
    return (values as unknown[][]).map((row) => rowToItem(cols, row));
  }

  async getById(id: string): Promise<ItemRecord | null> {
    const stmt = this.db.prepare(
      "SELECT id, title, body, updated_at FROM items WHERE id = ?",
    );
    stmt.bind([id]);
    if (!stmt.step()) {
      stmt.free();
      return null;
    }
    const row = stmt.getAsObject() as Record<string, unknown>;
    stmt.free();
    return {
      id: String(row.id),
      title: String(row.title),
      body: String(row.body ?? ""),
      updatedAt: String(row.updated_at),
    };
  }

  async create(input: ItemInput): Promise<ItemRecord> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.run(
      "INSERT INTO items (id, title, body, updated_at) VALUES (?, ?, ?, ?)",
      [id, input.title, input.body ?? "", now],
    );
    return {
      id,
      title: input.title,
      body: input.body ?? "",
      updatedAt: now,
    };
  }

  async update(id: string, input: Partial<ItemInput>): Promise<ItemRecord> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`Item not found: ${id}`);
    const title = input.title ?? existing.title;
    const body = input.body ?? existing.body;
    const now = new Date().toISOString();
    this.db.run(
      "UPDATE items SET title = ?, body = ?, updated_at = ? WHERE id = ?",
      [title, body, now, id],
    );
    return { id, title, body, updatedAt: now };
  }

  async delete(id: string): Promise<void> {
    this.db.run("DELETE FROM items WHERE id = ?", [id]);
  }
}
