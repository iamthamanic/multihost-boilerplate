# AI Agent Guide — Multihost Boilerplate

Read [MULTIHOST_BLUEPRINT.md](./MULTIHOST_BLUEPRINT.md) first.

## Folder rules

| Path | UI may import? |
|------|----------------|
| `src/lib/api/` | **Yes** (facades only) |
| `src/hooks/` | **Yes** |
| `src/components/` | **Yes** (no provider SDKs) |
| `src/lib/api-adapter/` | **No** |
| `src/backend/` | **No** |

## Provider transport (Phase 3)

Server: `CLOUD_PROVIDER=memory|appwrite|supabase` — see [PROVIDER_TRANSPORT.md](./PROVIDER_TRANSPORT.md).
Client: unchanged OpenAPI `/v1/*` via `cloud-fetch`.

## Three axes (never merge)

1. **Shell** — `src/runtime/`
2. **Cloud session** — `src/lib/auth/`
3. **Project hosting** — `manifest.hostingMode` + `placement-router.ts`

## Prompt template

```text
Build [APP NAME] using docs/MULTIHOST_BLUEPRINT.md in this repo.

Requirements:
- Desktop-first: Tauri + React, default LOCAL projects (offline).
- Cloud optional: Model A promote (stub → implement in Phase 2).
- hostingMode: LOCAL | CLOUD | LOCAL_ARCHIVED — no sync.* fields.
- Domain glossary: extend docs/DOMAIN_GLOSSAR.md.
- UI imports only src/lib/api and src/hooks.
- Gate features with src/capabilities/registry.ts.
```
