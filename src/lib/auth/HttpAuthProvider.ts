/**
 * HTTP JWT auth — cloud session via OpenAPI /v1/auth/* (provider-neutral).
 * Location: src/lib/auth/HttpAuthProvider.ts
 */

import { getCloudApiBaseUrl } from "@/lib/cloud/cloud-config";
import type { AuthProvider, AuthSession } from "./AuthProvider";

const TOKEN_KEY = "multihost.cloudToken";
const USER_KEY = "multihost.cloudUser";

type SessionListener = (session: AuthSession | null) => void;

export class HttpAuthProvider implements AuthProvider {
  private session: AuthSession | null = null;
  private readonly listeners = new Set<SessionListener>();

  constructor() {
    this.session = this.loadStoredSession();
  }

  private loadStoredSession(): AuthSession | null {
    if (typeof localStorage === "undefined") return null;
    const token = localStorage.getItem(TOKEN_KEY);
    const userId = localStorage.getItem(USER_KEY);
    if (!token || !userId) return null;
    return { accessToken: token, userId, email: null };
  }

  private persist(session: AuthSession | null): void {
    if (typeof localStorage === "undefined") return;
    if (!session?.accessToken) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return;
    }
    localStorage.setItem(TOKEN_KEY, session.accessToken);
    if (session.userId) localStorage.setItem(USER_KEY, session.userId);
  }

  private emit(session: AuthSession | null): void {
    for (const listener of this.listeners) {
      listener(session);
    }
  }

  private setSession(session: AuthSession | null): void {
    this.session = session;
    this.persist(session);
    this.emit(session);
  }

  async getSession(): Promise<AuthSession | null> {
    return this.session;
  }

  async getAccessToken(): Promise<string | null> {
    return this.session?.accessToken ?? null;
  }

  async hasActiveSession(): Promise<boolean> {
    return Boolean(this.session?.accessToken);
  }

  async signIn(email: string, password: string): Promise<AuthSession> {
    const base = getCloudApiBaseUrl();
    if (!base) throw new Error("Cloud API is not configured.");

    const response = await fetch(`${base}/v1/auth/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error("Sign-in failed. Check credentials.");
    }

    const data = (await response.json()) as {
      accessToken: string;
      userId: string;
      email?: string;
    };

    const session: AuthSession = {
      accessToken: data.accessToken,
      userId: data.userId,
      email: data.email ?? email,
    };
    this.setSession(session);
    return session;
  }

  async signOut(): Promise<void> {
    const base = getCloudApiBaseUrl();
    const token = this.session?.accessToken;
    if (base && token) {
      await fetch(`${base}/v1/auth/signout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    this.setSession(null);
  }

  onAuthStateChange(callback: (session: AuthSession | null) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }
}
