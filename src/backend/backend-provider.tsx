/**
 * Backend React provider — creates AppBackend from runtime + open project.
 * Location: src/backend/backend-provider.tsx
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import type { AppBackend } from "./AppBackend";
import { createBackend } from "./create-backend";
import { setBackendInstance } from "./backend-instance";
import { setAuthRuntime } from "@/lib/auth/getAuthClient";
import { setBackendRuntimeProfile } from "@/lib/api-adapter/runtime-dispatch";
import { useRuntime } from "@/runtime/runtime-provider";
import { useLocalProject } from "@/hooks/useLocalProject";

const BackendCtx = createContext<AppBackend | null>(null);

export function BackendProvider({ children }: { children: ReactNode }) {
  const runtime = useRuntime();
  const { project } = useLocalProject();

  const backend = useMemo(
    () => createBackend(runtime, project),
    [runtime, project],
  );

  useEffect(() => {
    setAuthRuntime(runtime);
    setBackendRuntimeProfile(runtime.profile);
    setBackendInstance(backend);
    return () => setBackendInstance(null);
  }, [runtime, backend]);

  return (
    <BackendCtx.Provider value={backend}>{children}</BackendCtx.Provider>
  );
}

export function useBackend(): AppBackend {
  const backend = useContext(BackendCtx);
  if (!backend) throw new Error("useBackend requires BackendProvider");
  return backend;
}
