/**
 * Provider-agnostic auth interface (Axis 2 — cloud session).
 * Location: src/lib/auth/AuthProvider.ts
 */

export interface AuthSession {
  accessToken: string | null;
  userId: string | null;
  email?: string | null;
}

export interface AuthProvider {
  getSession(): Promise<AuthSession | null>;
  getAccessToken(): Promise<string | null>;
  hasActiveSession(): Promise<boolean>;
  signIn(email: string, password: string): Promise<AuthSession>;
  signOut(): Promise<void>;
  onAuthStateChange(
    callback: (session: AuthSession | null) => void,
  ): () => void;
}
