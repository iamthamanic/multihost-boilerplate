/**
 * SSE realtime client for cloud projects (Authorization header, no query token).
 * Location: src/backend/cloud/realtime-client.ts
 */

import { fetchEventSource } from "@microsoft/fetch-event-source";
import { getCloudApiBaseUrl } from "@/lib/cloud/cloud-config";
import type { ProjectRealtimeEvent } from "@/backend/AppBackend";

export function subscribeProjectEvents(
  cloudProjectId: string,
  accessToken: string,
  onEvent: (event: ProjectRealtimeEvent) => void,
): () => void {
  const base = getCloudApiBaseUrl();
  if (!base) {
    return () => {};
  }

  const controller = new AbortController();
  const url = `${base}/v1/projects/${cloudProjectId}/events`;

  void fetchEventSource(url, {
    signal: controller.signal,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "text/event-stream",
    },
    onmessage(message) {
      if (message.event !== "project" || !message.data) return;
      try {
        const event = JSON.parse(message.data) as ProjectRealtimeEvent;
        onEvent(event);
      } catch {
        /* ignore malformed */
      }
    },
    onerror() {
      /* fetch-event-source retries; errors are non-fatal */
    },
  });

  return () => controller.abort();
}
