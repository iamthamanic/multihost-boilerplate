/**
 * Tauri workspace invoke helpers.
 * Location: src/local/workspace/workspace-tauri.ts
 */

import { invoke } from "@tauri-apps/api/core";
import { isDesktopShell } from "@/runtime/detect-runtime";

export async function pickWorkspaceFolder(): Promise<string> {
  if (!isDesktopShell()) {
    throw new Error("Workspace picker requires the desktop app.");
  }
  return invoke<string>("pick_workspace_folder");
}

export async function registerWorkspaceScope(path: string): Promise<void> {
  await invoke("register_workspace_scope", { path });
}

export async function getStoredWorkspaceRootTauri(): Promise<string | null> {
  if (!isDesktopShell()) return null;
  return invoke<string | null>("get_stored_workspace_root");
}
