/**
 * Workspace root persistence (localStorage).
 * Location: src/local/workspace/workspace-store.ts
 */

const STORAGE_KEY = "multihost.workspaceRoot";

export function getStoredWorkspaceRoot(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY);
}

export function setStoredWorkspaceRoot(path: string): void {
  localStorage.setItem(STORAGE_KEY, path);
}

export function clearStoredWorkspaceRoot(): void {
  localStorage.removeItem(STORAGE_KEY);
}
