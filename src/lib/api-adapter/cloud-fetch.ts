/**
 * Provider-neutral HTTP client for OpenAPI v1 cloud routes.
 * Location: src/lib/api-adapter/cloud-fetch.ts
 */

import { getCloudApiBaseUrl } from "@/lib/cloud/cloud-config";
import { getAuthClient } from "@/lib/auth/getAuthClient";

export class CloudFetchError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "CloudFetchError";
    this.status = status;
  }
}

export interface CloudFetchOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export async function cloudFetch<T>(
  path: string,
  options: CloudFetchOptions = {},
): Promise<T> {
  const base = getCloudApiBaseUrl();
  if (!base) {
    throw new Error("VITE_CLOUD_API_BASE_URL is not configured.");
  }

  const token =
    options.token ?? (await getAuthClient().getAccessToken()) ?? undefined;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${base}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new CloudFetchError(
      response.status,
      text || `Cloud request failed: ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
