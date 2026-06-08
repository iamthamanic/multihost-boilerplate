/**
 * No-op auth for local-only work — no login required at startup.
 * Location: src/lib/auth/LocalNoAuthProvider.ts
 */

import type { AuthProvider, AuthSession } from "./AuthProvider";

const LOCAL_SESSION: AuthSession = {
  accessToken: null,
  userId: "local-user",
  email: null,
};

export class LocalNoAuthProvider implements AuthProvider {
  async getSession(): Promise<AuthSession | null> {
    return LOCAL_SESSION;
  }

  async getAccessToken(): Promise<string | null> {
    return null;
  }

  async hasActiveSession(): Promise<boolean> {
    return false;
  }

  async signIn(): Promise<AuthSession> {
    throw new Error("Local mode does not support cloud sign-in.");
  }

  async signOut(): Promise<void> {
    /* no-op */
  }

  onAuthStateChange(): () => void {
    return () => {};
  }
}
