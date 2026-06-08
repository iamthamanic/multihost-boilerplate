/**
 * Cloud login form — Axis 2 session (optional for local work).
 * Location: src/components/CloudLoginForm.tsx
 */

import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/useAuth";
import { isCloudApiConfigured } from "@/lib/cloud/cloud-config";

export function CloudLoginForm() {
  const { auth, session } = useAuth();
  const [email, setEmail] = useState("demo@multihost.local");
  const [password, setPassword] = useState("demo1234");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isCloudApiConfigured()) {
    return (
      <p className="text-sm opacity-70">
        Cloud API nicht konfiguriert. Setze{" "}
        <code className="font-mono text-xs">VITE_CLOUD_API_BASE_URL</code>.
      </p>
    );
  }

  if (session?.accessToken) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge badge-success">Cloud-Session aktiv</span>
        <span className="text-sm opacity-70">{session.email ?? session.userId}</span>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={() => void auth.signOut()}
        >
          Abmelden
        </button>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Anmeldung fehlgeschlagen");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <p className="text-sm opacity-70">
        Demo: demo@multihost.local / demo1234
      </p>
      <input
        className="input input-bordered input-sm"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="E-Mail"
        aria-label="Cloud E-Mail"
        disabled={busy}
      />
      <input
        className="input input-bordered input-sm"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Passwort"
        aria-label="Cloud Passwort"
        disabled={busy}
      />
      {error ? <p className="text-sm text-error">{error}</p> : null}
      <button type="submit" className="btn btn-secondary btn-sm" disabled={busy}>
        {busy ? "Anmelden…" : "Cloud anmelden"}
      </button>
    </form>
  );
}
