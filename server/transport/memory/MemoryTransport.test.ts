import initSqlJs from "sql.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MemoryTransport, TransportAuthError } from "./MemoryTransport.js";

async function createTestBundle() {
  const SQL = await initSqlJs({
    locateFile: (file) =>
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "../../../node_modules/sql.js/dist",
        file,
      ),
  });
  const db = new SQL.Database();
  db.run(
    "CREATE TABLE items (id TEXT PRIMARY KEY, title TEXT, body TEXT, updated_at TEXT)",
  );
  db.run(
    "INSERT INTO items VALUES ('item-1', 'Hello', '', '2024-01-01T00:00:00.000Z')",
  );
  const bytes = db.export();
  db.close();

  return {
    manifest: {
      format: "multihost-project",
      version: 1,
      projectId: "00000000-0000-4000-8000-000000000001",
      title: "Bundle Test",
      hostingMode: "LOCAL",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
    },
    databaseBase64: Buffer.from(bytes).toString("base64"),
    assets: [{ relativePath: "logo.png", contentBase64: "aGVsbG8=" }],
  };
}

describe("MemoryTransport", () => {
  it("signs in demo user", async () => {
    const t = new MemoryTransport();
    const session = await t.signIn("demo@multihost.local", "demo1234");
    expect(session.accessToken).toBeTruthy();
    expect(await t.resolveUserId(session.accessToken)).toBe(session.userId);
  });

  it("promotes project with bundle idempotently", async () => {
    const t = new MemoryTransport();
    const { accessToken } = await t.signIn("demo@multihost.local", "demo1234");
    const bundle = await createTestBundle();

    const first = await t.promote(accessToken, {
      localProjectId: "local-1",
      title: "My Project",
      bundle,
    });
    const second = await t.promote(accessToken, {
      localProjectId: "local-1",
      title: "My Project",
      bundle,
    });

    expect(second.cloudProjectId).toBe(first.cloudProjectId);
    expect(second.idempotent).toBe(true);
  });

  it("stores bundle and exposes archive snapshot", async () => {
    const t = new MemoryTransport();
    const { accessToken } = await t.signIn("demo@multihost.local", "demo1234");
    const bundle = await createTestBundle();
    const { cloudProjectId } = await t.promote(accessToken, {
      localProjectId: "local-snap",
      title: "Snapshot",
      bundle,
    });

    const snapshot = await t.refreshArchiveSnapshot(accessToken, cloudProjectId);
    expect(snapshot.databaseBase64).toBe(bundle.databaseBase64);
    expect(snapshot.assets).toHaveLength(1);

    const items = await t.listItems(accessToken, cloudProjectId);
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("Hello");
  });

  it("lists and creates cloud projects", async () => {
    const t = new MemoryTransport();
    const { accessToken } = await t.signIn("demo@multihost.local", "demo1234");

    const { cloudProjectId } = await t.createProject(accessToken, {
      title: "Team First",
    });
    const list = await t.listProjects(accessToken);
    expect(list.some((p) => p.id === cloudProjectId)).toBe(true);
  });

  it("CRUD items and broadcasts realtime", async () => {
    const t = new MemoryTransport();
    const { accessToken } = await t.signIn("demo@multihost.local", "demo1234");
    const { cloudProjectId } = await t.createProject(accessToken, {
      title: "CRUD",
    });

    const events: string[] = [];
    t.subscribe(cloudProjectId, (e) => events.push(e.type));

    const item = await t.createItem(accessToken, cloudProjectId, {
      title: "A",
    });
    expect(item.title).toBe("A");
    expect(events).toContain("item.created");

    const list = await t.listItems(accessToken, cloudProjectId);
    expect(list).toHaveLength(1);
  });

  it("rejects invalid credentials", async () => {
    const t = new MemoryTransport();
    await expect(t.signIn("bad", "bad")).rejects.toBeInstanceOf(
      TransportAuthError,
    );
  });

  it("enforces project roles", async () => {
    const t = new MemoryTransport();
    const owner = await t.signIn("demo@multihost.local", "demo1234");
    const { cloudProjectId } = await t.createProject(owner.accessToken, {
      title: "Private",
    });
    const role = await t.getProjectRole(owner.accessToken, cloudProjectId);
    expect(role).toBe("owner");
  });
});
