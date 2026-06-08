# Roadmap

## Completed

- Phase 0–3: Local runtime, cloud API, provider transports
- Phase 4: Full Model A promote (manifest + SQLite + assets, progress UI, rollback)
- Phase 5: Cloud lifecycle (list/create/open, team-first, online gate)
- Phase 6: Authz, rate limiting, Zod validation, CI, SSE Authorization header
- Phase 7: Workspace scanner, open existing projects, desktop CI check
- Phase 9: Docker Compose self-host

## Optional (per product)

- **Phase 8 — AI**: Capability kinds (`AI_LOCAL`, `AI_BYOK`, `AI_MANAGED`) exist in the capability registry. Implement via product-specific plugins (e.g. `AiAnalysisPort`, BYOK keychain) — not part of the generic boilerplate.

## Future

- Resumable/chunked promote for very large project bundles (>50 MB)
- Full `tauri build` artifact CI (currently `cargo check` only)
- Redis rate limiter for multi-instance production
