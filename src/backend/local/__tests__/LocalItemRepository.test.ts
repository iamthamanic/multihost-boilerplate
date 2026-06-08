import { afterEach, describe, expect, it } from "vitest";
import { LocalDb } from "../LocalDb";
import { LocalItemRepository } from "../LocalItemRepository";

describe("LocalItemRepository", () => {
  let db: LocalDb | null = null;

  afterEach(async () => {
    if (db) await db.close();
    db = null;
  });

  it("creates and lists items", async () => {
    db = await LocalDb.openInMemory();
    const repo = new LocalItemRepository(db.db);
    const created = await repo.create({ title: "First", body: "Hello" });
    const items = await repo.list();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe(created.id);
    expect(items[0]?.title).toBe("First");
  });

  it("updates and deletes items", async () => {
    db = await LocalDb.openInMemory();
    const repo = new LocalItemRepository(db.db);
    const created = await repo.create({ title: "A", body: "" });
    const updated = await repo.update(created.id, { title: "B" });
    expect(updated.title).toBe("B");
    await repo.delete(created.id);
    expect(await repo.list()).toHaveLength(0);
  });
});
