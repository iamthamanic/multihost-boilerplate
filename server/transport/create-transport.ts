/**
 * Transport factory — one switch for deployment target (DRY).
 * Location: server/transport/create-transport.ts
 */

import { AppwriteTransport } from "./appwrite/AppwriteTransport.js";
import { MemoryTransport } from "./memory/MemoryTransport.js";
import { SupabaseTransport } from "./supabase/SupabaseTransport.js";
import type { CloudProvider, CloudTransport } from "./types.js";

export function createTransport(): CloudTransport {
  const provider = (process.env.CLOUD_PROVIDER ?? "memory") as CloudProvider;

  switch (provider) {
    case "memory":
      return new MemoryTransport();
    case "appwrite":
      return new AppwriteTransport();
    case "supabase":
      return new SupabaseTransport();
    default:
      throw new Error(`Unknown CLOUD_PROVIDER: ${provider}`);
  }
}
