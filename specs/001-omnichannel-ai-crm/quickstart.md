# Quickstart: local development (Omnichannel AI CRM)

**Branch**: `001-omnichannel-ai-crm` | **Date**: 2026-03-29

## Prerequisites

- Docker + Docker Compose (for Postgres, Redis, RabbitMQ).
- Node.js 22+ and **pnpm** 9+.
- API keys (optional for stub mode): Deepgram, ElevenLabs, LLM provider.

## 1. Start infrastructure

From repo root (after `infra/docker-compose.yml` exists in implementation):

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis rabbitmq
```

Default ports (suggested): Postgres **5432**, Redis **6379**, RabbitMQ **5672** / UI **15672**.

## 2. Configure environment

Create `.env.local` per service (or root `.env` with monorepo loader):

- `DATABASE_URL=postgresql://...`
- `REDIS_URL=redis://localhost:6379`
- `RABBITMQ_URL=amqp://guest:guest@localhost:5672`
- `JWT_SIGNING_KEY=dev-only-secret`
- `ENCRYPTION_MASTER_KEY=<32-byte base64>` for Integration Proxy dev envelope

## 3. Run services (order)

1. **Main API** (`services/api-gateway`) — migrations + RLS bootstrap, exposes REST.
2. **Integration Proxy** — depends on Main API secret metadata endpoints (or shared DB read in dev only).
3. **Flow Engine** — consumes `channel.message.ingested`, calls internal APIs.
4. **WhatsApp Worker** — optional; requires Baileys session strategy.
5. **Voice Gateway** — WebSocket on `:3001` (example).
6. **Web** (`apps/web`) — Next.js on `:3000`.

Exact `pnpm` scripts are added during implementation; target:

```bash
pnpm install
pnpm dev:infra   # if scripted
pnpm dev:api
pnpm dev:flow
pnpm dev:web
```

## 4. Smoke checks

- **Health**: `GET /health` on each HTTP service.
- **RLS**: Run two tenant fixtures; confirm cross-tenant `GET` returns 404/empty (see `data-model.md`).
- **Bus**: Publish a fake `channel.message.ingested` payload validated by
  `contracts/message-event.schema.json`; Flow Engine ACKs and writes step log.
- **Voice**: Connect WebSocket per `contracts/voice-gateway-protocol.md`; stream silence; expect `session.ready`.

## 5. Spec Kit artifacts

| Artifact | Path |
|----------|------|
| Plan | `specs/001-omnichannel-ai-crm/plan.md` |
| Research | `specs/001-omnichannel-ai-crm/research.md` |
| Data model | `specs/001-omnichannel-ai-crm/data-model.md` |
| Contracts | `specs/001-omnichannel-ai-crm/contracts/` |

## 6. Next implementation boundary

Recommended first boundary (answers “start with schema?”): **yes** — land **PostgreSQL migrations + RLS** for
`tenants`, `tenant_users`, `channel_connectors`, `flow_definitions`, `flow_publishes`, `conversations`,
`agent_targets` per `data-model.md`, then wire **RabbitMQ publisher** in the WhatsApp Worker using
`message-event.schema.json`.
