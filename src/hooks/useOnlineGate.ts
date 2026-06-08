/**
 * Online gate for CLOUD editing (Blueprint §12.5).
 * Location: src/hooks/useOnlineGate.ts
 */

import { useEffect, useState } from "react";
import { getCloudApiBaseUrl, isCloudApiConfigured } from "@/lib/cloud/cloud-config";

export function useOnlineGate() {
  const cloudConfigured = isCloudApiConfigured();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [cloudHealthOk, setCloudHealthOk] = useState<boolean | null>(
    cloudConfigured ? null : false,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!cloudConfigured || !isOnline) return;

    const base = getCloudApiBaseUrl();
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch(`${base}/health`, {
          method: "GET",
          signal: AbortSignal.timeout(5000),
        });
        if (!cancelled) {
          setCloudHealthOk(response.ok);
        }
      } catch {
        if (!cancelled) setCloudHealthOk(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOnline, cloudConfigured]);

  const isCloudReachable =
    cloudConfigured && isOnline && cloudHealthOk === true;
  const canEditCloud = isCloudReachable;

  return { isOnline, isCloudReachable, canEditCloud };
}
