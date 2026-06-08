/**
 * React context for runtime profile (Axis 1).
 * Location: src/runtime/runtime-provider.tsx
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { detectRuntime } from "./detect-runtime";
import type { RuntimeConfig } from "./runtime-config";
import type { RuntimeProfile } from "./runtime-profile";

interface RuntimeContextValue {
  runtime: RuntimeConfig;
  setProfile: (profile: RuntimeProfile) => void;
}

const RuntimeContext = createContext<RuntimeContextValue | null>(null);

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const [runtime, setRuntime] = useState<RuntimeConfig>(() => detectRuntime());

  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as Window & { __MULTIHOST_RUNTIME__?: RuntimeConfig }).__MULTIHOST_RUNTIME__ =
        runtime;
    }
  }, [runtime]);

  const setProfile = useCallback((profile: RuntimeProfile) => {
    setRuntime((prev) => ({
      ...prev,
      profile,
      isDesktop: prev.isDesktop,
      isBrowser: prev.isBrowser,
    }));
  }, []);

  const value = useMemo(
    () => ({ runtime, setProfile }),
    [runtime, setProfile],
  );

  return (
    <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>
  );
}

export function useRuntime(): RuntimeConfig {
  const ctx = useContext(RuntimeContext);
  if (!ctx) throw new Error("useRuntime requires RuntimeProvider");
  return ctx.runtime;
}
