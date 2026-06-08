/**
 * Asset path validation for promote bundles.
 * Location: src/backend/promote/asset-path.ts
 */

export class InvalidAssetPathError extends Error {
  constructor(path: string) {
    super(`Invalid asset path: ${path}`);
    this.name = "InvalidAssetPathError";
  }
}

export function validateAssetPath(relativePath: string): void {
  if (
    !relativePath ||
    relativePath.includes("..") ||
    relativePath.startsWith("/") ||
    relativePath.includes("\\")
  ) {
    throw new InvalidAssetPathError(relativePath);
  }
}
