# Self-Hosted Deployment

Run the same OpenAPI `/v1/*` contract on your own infrastructure.

## Quick start (Docker Compose)

```bash
docker compose up --build
```

API: `http://localhost:8787`  
Health: `GET /health`

Point the Vite app at the API:

```env
VITE_CLOUD_API_BASE_URL=http://localhost:8787
```

## Managed vs self-hosted

| Mode | API | Frontend |
|------|-----|----------|
| Managed (Vercel + hosted API) | Railway/Fly/your API host | Vercel static (`npm run build`) |
| Self-hosted | `docker compose up` or custom Node host | Same Vite build, any static host |

The client never imports provider SDKs — only `/v1/*`.

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `CLOUD_PROVIDER` | `memory` | `memory` \| `appwrite` \| `supabase` |
| `CLOUD_API_PORT` | `8787` | Listen port |
| `CORS_ORIGIN` | `http://localhost:3000` | Comma-separated allowed origins |
| `RATE_LIMIT_RPM` | `120` | Requests per minute per IP on `/v1/*` |
| `PROMOTE_MAX_BYTES` | `52428800` | Max promote bundle size (50 MB) |

Provider-specific vars: see [PROVIDER_TRANSPORT.md](./PROVIDER_TRANSPORT.md).

## Production notes

- Use Redis-backed rate limiting for multi-instance APIs (in-memory limiter is dev-only).
- Deploy API separately from the Vite frontend.
- For Supabase self-host, apply [supabase/schema.sql](./supabase/schema.sql) to your Postgres instance.
