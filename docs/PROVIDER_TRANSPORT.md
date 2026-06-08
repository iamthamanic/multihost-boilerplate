# Provider Transport (Phase 3)

OpenAPI v1 bleibt stabil. Nur der **Server-Transport** wechselt per `CLOUD_PROVIDER`.

```
Client (cloud-fetch) → OpenAPI /v1/* → Hono (create-app.ts) → CloudTransport
                                                              ├─ memory (default)
                                                              ├─ appwrite
                                                              └─ supabase
```

**UI und Placement-Router ändern sich nicht.**

## Auswahl

| CLOUD_PROVIDER | Wann |
|----------------|------|
| `memory` | Lokale Entwicklung (Default) |
| `appwrite` | Appwrite Cloud oder Self-Hosted |
| `supabase` | Supabase Cloud oder Self-Hosted |

## Memory (Default)

```bash
npm run dev:cloud
# CLOUD_PROVIDER=memory (implicit)
```

Demo-Login: `demo@multihost.local` / `demo1234`

## Appwrite

### Env (server)

```env
CLOUD_PROVIDER=appwrite
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your-project-id
APPWRITE_API_KEY=your-api-key
APPWRITE_DATABASE_ID=multihost
APPWRITE_PROJECTS_COLLECTION=projects
APPWRITE_ITEMS_COLLECTION=items
APPWRITE_PROMOTE_COLLECTION=promote_keys
```

### Collections

| Collection | Attributes |
|------------|------------|
| `projects` | title (string), localProjectId (string), createdAt (string) |
| `items` | projectId, itemId, title, body, updatedAt |
| `promote_keys` | localProjectId, cloudProjectId |

Auth: Appwrite Users + Email/Password session.

## Supabase

### Env (server)

```env
CLOUD_PROVIDER=supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Schema

Run [docs/supabase/schema.sql](./supabase/schema.sql).

Auth: Supabase Auth (Email/Password). Create a user in Supabase dashboard.

## Client (unverändert)

```env
VITE_CLOUD_API_BASE_URL=http://localhost:8787
```

Der Client spricht immer dieselben `/v1/...` Routes — egal welcher Provider dahinter läuft.
