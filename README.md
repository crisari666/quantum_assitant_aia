# Quantum Assistant

Multi-tenant omnichannel AI CRM (Spec Kit feature `001-omnichannel-ai-crm`).

## Quickstart

1. Copy env: `cp .env.example .env` and adjust if needed.
2. Start infra: `docker compose -f infra/docker-compose.yml up -d`
3. Install: `pnpm install`
4. Build shared contracts: `pnpm --filter @quantum/contracts build`
5. Run DB migrations: `cd services/api-gateway && pnpm migration:run`
6. API: `pnpm dev:api` → [http://localhost:4000/health](http://localhost:4000/health)
7. Web: `pnpm dev:web` → [http://localhost:3000](http://localhost:3000)

**Demo login:** tenant slug `demo`, email `admin@demo.local`, password `password` (seeded by migration).

See `specs/001-omnichannel-ai-crm/quickstart.md` for the full smoke checklist.

## Monorepo layout

- `apps/web` — Next.js portal
- `services/api-gateway` — NestJS, PostgreSQL (RLS), JWT auth, CRM API
- `services/flow-engine` — NestJS worker (stubs; extend per `tasks.md`)
- `services/integration-proxy` — NestJS (stubs)
- `services/voice-gateway` — Fastify WebSocket voice shell
- `services/whatsapp-worker` — Baileys placeholder
- `packages/contracts` — canonical message validation

## PostgreSQL RLS

Migrations enable RLS + `FORCE` on tenant tables. The Docker `quantum` user is a **superuser** and bypasses RLS locally; use role `quantum_app` for isolation tests (see `infra/init-db.sql`).
