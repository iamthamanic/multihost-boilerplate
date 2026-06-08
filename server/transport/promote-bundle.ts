/**
 * Promote bundle validation + SQLite item extraction (server-side).
 * Location: server/transport/promote-bundle.ts
 */

import initSqlJs, { type SqlJsStatic } from "sql.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CloudItem, PromoteBundle } from "./types.js";

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: (file) =>
        path.join(
          path.dirname(fileURLToPath(import.meta.url)),
          "../../node_modules/sql.js/dist",
          file,
        ),
    });
  }
  return sqlJsPromise;
}

export class TransportBundleError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "TransportBundleError";
  }
}

export class TransportPayloadTooLargeError extends Error {
  readonly status = 413;
  constructor(message: string) {
    super(message);
    this.name = "TransportPayloadTooLargeError";
  }
}

export function validateAssetPath(relativePath: string): void {
  if (
    !relativePath ||
    relativePath.includes("..") ||
    relativePath.startsWith("/") ||
    relativePath.includes("\\")
  ) {
    throw new TransportBundleError(`Invalid asset path: ${relativePath}`);
  }
}

export function estimateBundleBytes(bundle: PromoteBundle): number {
  let size = bundle.databaseBase64.length;
  size += JSON.stringify(bundle.manifest).length;
  for (const asset of bundle.assets ?? []) {
    size += asset.relativePath.length + asset.contentBase64.length;
  }
  return size;
}

export function assertBundleSize(bundle: PromoteBundle, maxBytes: number): void {
  const size = estimateBundleBytes(bundle);
  if (size > maxBytes) {
    throw new TransportPayloadTooLargeError(
      `Promote bundle exceeds limit (${size} > ${maxBytes} bytes)`,
    );
  }
}

export function validatePromoteBundle(bundle: PromoteBundle): void {
  if (!bundle.manifest || typeof bundle.manifest !== "object") {
    throw new TransportBundleError("Bundle manifest is required.");
  }
  if (!bundle.databaseBase64?.trim()) {
    throw new TransportBundleError("Bundle databaseBase64 is required.");
  }
  try {
    Buffer.from(bundle.databaseBase64, "base64");
  } catch {
    throw new TransportBundleError("Invalid databaseBase64 encoding.");
  }
  for (const asset of bundle.assets ?? []) {
    validateAssetPath(asset.relativePath);
    if (!asset.contentBase64?.trim()) {
      throw new TransportBundleError(
        `Asset ${asset.relativePath} has empty content.`,
      );
    }
  }
}

export async function extractItemsFromDatabaseBase64(
  databaseBase64: string,
): Promise<CloudItem[]> {
  const SQL = await getSqlJs();
  const bytes = Buffer.from(databaseBase64, "base64");
  const db = new SQL.Database(new Uint8Array(bytes));
  try {
    const result = db.exec(
      "SELECT id, title, body, updated_at FROM items ORDER BY updated_at DESC",
    );
    if (!result.length) return [];
    const { columns, values } = result[0]!;
    return values.map((row) => {
      const record: Record<string, string> = {};
      columns.forEach((col, i) => {
        record[col] = String(row[i] ?? "");
      });
      return {
        id: record.id,
        title: record.title,
        body: record.body ?? "",
        updatedAt: record.updated_at,
      };
    });
  } finally {
    db.close();
  }
}
