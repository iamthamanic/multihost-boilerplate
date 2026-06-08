/**
 * Cloud API base URL — single source for HTTP + realtime.
 * Location: src/lib/cloud/cloud-config.ts
 */

export function getCloudApiBaseUrl(): string | null {
  const raw = import.meta.env.VITE_CLOUD_API_BASE_URL;
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (trimmed === "") return "";
  return trimmed.replace(/\/$/, "");
}

export function isCloudApiConfigured(): boolean {
  return import.meta.env.VITE_CLOUD_API_BASE_URL !== undefined;
}
