/**
 * Collects manifest + SQLite + assets for Model A promote.
 * Location: src/backend/promote/PromoteBundleCollector.ts
 */

import type { LocalProjectContext } from "@/backend/local/LocalProjectContext";
import {
  readDatabaseBytes,
  readProjectAssets,
} from "@/local/project-folder";
import type { ProjectManifest } from "@/local/project-manifest";
import { validateAssetPath } from "@/backend/promote/asset-path";

export interface PromoteBundleAsset {
  relativePath: string;
  contentBase64: string;
}

export interface PromoteBundle {
  manifest: ProjectManifest;
  databaseBase64: string;
  assets: PromoteBundleAsset[];
}

export class PromoteBundleCollector {
  async collect(ctx: LocalProjectContext): Promise<PromoteBundle> {
    const databaseBytes = ctx.dirPath.startsWith("memory://")
      ? ctx.db.exportBytes()
      : await readDatabaseBytes(ctx.dirPath);

    const assets = ctx.dirPath.startsWith("memory://")
      ? []
      : await readProjectAssets(ctx.dirPath);

    for (const asset of assets) {
      validateAssetPath(asset.relativePath);
    }

    return {
      manifest: { ...ctx.manifest },
      databaseBase64: bytesToBase64(databaseBytes),
      assets,
    };
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
