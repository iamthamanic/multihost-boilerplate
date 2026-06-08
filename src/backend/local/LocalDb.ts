/**
 * sql.js wrapper for local project SQLite files.
 * Location: src/backend/local/LocalDb.ts
 */

import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { PROJECT_SCHEMA_SQL } from "@/local/project-schema";

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

async function createSqlJs(): Promise<SqlJsStatic> {
  if (typeof window === "undefined") {
    const [{ default: path }, { fileURLToPath }] = await Promise.all([
      import("node:path"),
      import("node:url"),
    ]);
    return initSqlJs({
      locateFile: (file) =>
        path.join(
          path.dirname(fileURLToPath(import.meta.url)),
          "../../../node_modules/sql.js/dist",
          file,
        ),
    });
  }
  return initSqlJs({ locateFile: () => sqlWasmUrl });
}

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = createSqlJs();
  }
  return sqlJsPromise;
}

export class LocalDb {
  readonly db: Database;
  private persistFn: (data: Uint8Array) => Promise<void>;

  private constructor(
    db: Database,
    persistFn: (data: Uint8Array) => Promise<void>,
  ) {
    this.db = db;
    this.persistFn = persistFn;
  }

  static async openInMemory(): Promise<LocalDb> {
    const SQL = await getSqlJs();
    const db = new SQL.Database();
    db.run(PROJECT_SCHEMA_SQL);
    return new LocalDb(db, async () => {});
  }

  static async openFromBytes(
    bytes: Uint8Array,
    persistFn: (data: Uint8Array) => Promise<void>,
  ): Promise<LocalDb> {
    const SQL = await getSqlJs();
    const db = new SQL.Database(bytes);
    db.run(PROJECT_SCHEMA_SQL);
    return new LocalDb(db, persistFn);
  }

  exportBytes(): Uint8Array {
    return this.db.export();
  }

  async persist(): Promise<void> {
    await this.persistFn(this.exportBytes());
  }

  async close(): Promise<void> {
    this.db.close();
  }
}
