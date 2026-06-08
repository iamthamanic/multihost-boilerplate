# Multihost Boilerplate

Local-first starter repo following [docs/MULTIHOST_BLUEPRINT.md](./docs/MULTIHOST_BLUEPRINT.md).

## Stack

- Tauri 2 + React + TypeScript + Vite
- Tailwind CSS + DaisyUI
- sql.js (local SQLite)
- Hono dev cloud API (OpenAPI v1)
- Vitest

## Scripts

```bash
npm install
npm run dev              # browser @ localhost:3000
npm run dev:cloud        # cloud API @ localhost:8787
npm run dev:full         # cloud API + vite together
npm run dev:desktop      # Tauri desktop shell
npm test
npm run typecheck
npm run build
```

## Cloud dev flow (Phase 2+)

1. Copy `.env.example` → `.env` and set `VITE_CLOUD_API_BASE_URL=http://localhost:8787`
2. `npm run dev:full`
3. Browser: **Dev-Projekt öffnen** → Items anlegen
4. **Cloud anmelden** (demo@multihost.local / demo1234)
5. **Cloud / Team aktivieren** → Model A promote → Cloud-Projekt + Realtime

## Browser local dev (optional)

```env
VITE_MULTIHOST_RUNTIME=local
VITE_MULTIHOST_ALLOW_BROWSER_LOCAL=1
```

## Architecture

- **Axis 1:** `src/runtime/` — shell profile
- **Axis 2:** `src/lib/auth/` — `HttpAuthProvider` when cloud API configured
- **Axis 3:** `manifest.hostingMode` + `src/lib/api-adapter/placement-router.ts`

UI imports **only** `src/lib/api/*` and `src/hooks/*`.

## Phase status

| Feature | Status |
|---------|--------|
| LOCAL offline CRUD | Done |
| Placement router + archive guard | Done |
| Capability registry | Done |
| Cloud HTTP (`cloud-fetch`, `items-cloud`) | Done |
| Auth login (`HttpAuthProvider`) | Done |
| Model A promote (`HttpPromoteService`) | Done |
| Realtime SSE (`CloudLiveBackend.subscribe`) | Done |
| Provider transport (`memory` / `appwrite` / `supabase`) | Done |

See [docs/PROVIDER_TRANSPORT.md](./docs/PROVIDER_TRANSPORT.md) for Appwrite/Supabase setup.
