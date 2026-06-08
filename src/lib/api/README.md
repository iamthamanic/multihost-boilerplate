# Domain facades (`src/lib/api`)

**UI components and pages may import only from this folder** (and `src/hooks/`).

- `items-api.ts` — example facade delegating to `lib/api-adapter`
- Add new domain modules as `*-api.ts` re-exporting adapter functions

Do not import `@/backend/*` or provider SDKs from UI code.
