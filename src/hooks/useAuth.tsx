/**
 * Auth React context — wraps AuthProvider singleton.
 * Location: src/hooks/useAuth.tsx
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthProvider, AuthSession } from "@/lib/auth/AuthProvider";
import { getAuthClient } from "@/lib/auth/getAuthClient";

interface AuthContextValue {
  auth: AuthProvider;
  session: AuthSession | null;
}

const AuthCtx = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useMemo(() => getAuthClient(), []);
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    void auth.getSession().then(setSession);
    return auth.onAuthStateChange(setSession);
  }, [auth]);

  const value = useMemo(() => ({ auth, session }), [auth, session]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth requires AuthProvider");
  return ctx;
}
