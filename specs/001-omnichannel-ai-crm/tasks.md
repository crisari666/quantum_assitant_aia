---
description: "Task list for Omnichannel AI CRM Platform (001-omnichannel-ai-crm)"
---

# Tasks: Omnichannel AI CRM Platform

**Input**: Design documents from `/specs/001-omnichannel-ai-crm/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Omitted — the feature spec does not require TDD or mandatory test tasks. Add co-located `*.spec.ts` when implementing RLS and idempotent consumers.

**Organization**: Phases follow spec user stories P1–P5 (US1–US5). Paths match `plan.md` monorepo layout.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no blocking dependencies)
- **[USn]**: User story label (setup, foundational, and polish phases have **no** story label)

## Path Conventions

- `apps/web/` — Next.js portal  
- `services/api-gateway/`, `services/flow-engine/`, `services/integration-proxy/` — NestJS  
- `services/voice-gateway/` — Fastify + WebSocket  
- `services/whatsapp-worker/` — Node.js Baileys worker  
- `packages/contracts/` — shared types/schemas  
- `specs/001-omnichannel-ai-crm/contracts/` — source contracts (keep in sync with `packages/contracts/`)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Monorepo skeleton, local infra, tooling

- [x] T001 Create directory tree `apps/web/`, `services/api-gateway/`, `services/flow-engine/`, `services/integration-proxy/`, `services/whatsapp-worker/`, `services/voice-gateway/`, `packages/contracts/`, `infra/` per `specs/001-omnichannel-ai-crm/plan.md`
- [x] T002 Add root `package.json`, `pnpm-workspace.yaml`, and `tsconfig.base.json` (strict, NodeNext or bundler resolution per package)
- [x] T003 [P] Add `infra/docker-compose.yml` for PostgreSQL 16, Redis 7, RabbitMQ 3.13 with named volumes (ports per `specs/001-omnichannel-ai-crm/quickstart.md`)
- [x] T004 [P] Configure ESLint + Prettier + TypeScript project references for root and `packages/*`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared data plane, auth, messaging — **blocks all user stories**

**⚠️ CRITICAL**: No user story work until this phase completes.

- [x] T005 Add `packages/contracts/` exporting types and validators derived from `specs/001-omnichannel-ai-crm/contracts/message-event.schema.json` in `packages/contracts/src/index.ts`
- [x] T006 Scaffold NestJS `services/api-gateway/src/main.ts` and `services/api-gateway/src/app.module.ts` with `@nestjs/config`
- [x] T007 [P] Scaffold NestJS `services/flow-engine/src/main.ts` and `services/flow-engine/src/app.module.ts`
- [x] T008 [P] Scaffold NestJS `services/integration-proxy/src/main.ts` and `services/integration-proxy/src/app.module.ts`
- [x] T009 Add TypeORM (or chosen ORM) `DataSource` and migration runner config in `services/api-gateway/src/database/data-source.ts`
- [x] T010 Implement initial migrations under `services/api-gateway/src/database/migrations/` for `tenants`, `tenant_users`, `channel_connectors`, `flow_definitions`, `flow_publishes`, `conversations`, `conversation_events`, `contacts`, `leads`, `integration_secrets`, `calendar_connections`, `agent_targets` per `specs/001-omnichannel-ai-crm/data-model.md`
- [x] T011 Add PostgreSQL **RLS** `ENABLE ROW LEVEL SECURITY` and policies on all tenant-scoped tables in `services/api-gateway/src/database/migrations/` (session GUC `app.tenant_id` pattern)
- [x] T012 Tenant context: `TenantContextInterceptor` in `services/api-gateway/src/main.ts`; RLS GUC notes in `services/api-gateway/src/common/middleware/tenant-context.middleware.ts` (JWT available after guards; bind `set_config` per transaction when using `quantum_app`)
- [x] T013 Implement `AuthModule` JWT (access token includes `tenant_id`, `sub`) in `services/api-gateway/src/modules/auth/`
- [x] T014 [P] Register Redis clients (`ioredis`) in `services/api-gateway/src/infrastructure/redis/` and `services/flow-engine/src/infrastructure/redis/`
- [x] T015 [P] Register RabbitMQ connection + exchange `crm.events` (topic) publishers/consumers in `services/api-gateway/src/infrastructure/rabbitmq/` and `services/flow-engine/src/infrastructure/rabbitmq/` per `specs/001-omnichannel-ai-crm/contracts/rabbitmq-routing.md`
- [x] T016 Implement `GET /health` in `services/api-gateway/src/health.controller.ts`, `services/flow-engine/src/health.controller.ts`, `services/integration-proxy/src/health.controller.ts`
- [x] T017 Scaffold Next.js app under `apps/web/src/app/layout.tsx` with API base URL from env and shared fetch helper `apps/web/src/lib/api.ts`

**Checkpoint**: Postgres + RLS migrations apply cleanly; Redis/RabbitMQ reachable; all three Nest apps boot; web shell runs.

---

## Phase 3: User Story 1 — Isolated tenant workspace and lead memory (Priority: P1) MVP

**Goal**: Operators use a tenant-scoped workspace; leads/contacts stored with **no cross-tenant access**.

**Independent Test**: Two tenants, two operators; each sees only own CRM rows; RLS negative tests pass.

### Implementation

- [x] T018 [P] [US1] Add TypeORM entities `Tenant`, `TenantUser` in `services/api-gateway/src/database/entities/` (central entities; wired by `TenantsModule`)
- [x] T019 [P] [US1] Add TypeORM entities `Lead`, `Contact` in `services/api-gateway/src/database/entities/` (wired by `CrmModule`)
- [x] T020 [US1] Implement `TenantsModule` service + admin/self routes in `services/api-gateway/src/modules/tenants/tenants.service.ts` and `tenants.controller.ts`
- [x] T021 [US1] Implement `CrmModule` REST for leads/contacts in `services/api-gateway/src/modules/crm/crm.controller.ts` and `crm.service.ts`
- [x] T022 [US1] Add authenticated dashboard `apps/web/src/app/(authenticated)/dashboard/page.tsx` listing leads from api-gateway
- [x] T023 [US1] Add login page `apps/web/src/app/(auth)/login/page.tsx` posting to `services/api-gateway` auth routes

**Checkpoint**: MVP — tenant isolation + basic CRM UI usable.

---

## Phase 4: User Story 2 — Omnichannel conversations and automation (Priority: P2)

**Goal**: Inbound messages normalized to **MessageEvent**, published on RabbitMQ, consumed by Flow Engine; **voice** WebSocket path per protocol.

**Independent Test**: Send synthetic webhook → event on bus → conversation row/event persisted → stub outbound; open voice WS and complete `session.ready` handshake.

### Implementation

- [ ] T024 [P] [US2] Add entities `ChannelConnector`, `Conversation`, `ConversationEvent` in `services/api-gateway/src/modules/channels/entities/`
- [ ] T025 [US2] Implement channel webhook ingress validating and mapping payload in `services/api-gateway/src/modules/channels/webhook.controller.ts`
- [ ] T026 [US2] Implement `ChannelEventsPublisher` publishing `channel.message.ingested` with AJV validation against `packages/contracts` in `services/api-gateway/src/modules/channels/channel-events.publisher.ts`
- [ ] T027 [US2] Implement `MessageIngestedConsumer` + idempotency using Redis keys in `services/flow-engine/src/consumers/message-ingested.consumer.ts`
- [ ] T028 [US2] Implement `ApiGatewayClient` in `services/flow-engine/src/clients/api-gateway.client.ts` to persist `conversation_events` via internal routes (define guarded internal controllers under `services/api-gateway/src/internal/`)
- [ ] T029 [US2] Implement internal conversation append endpoint in `services/api-gateway/src/internal/conversation-events.internal.controller.ts`
- [ ] T030 [P] [US2] Implement `OutboundModule` internal dispatch endpoint in `services/api-gateway/src/modules/outbound/outbound.internal.controller.ts` for text replies
- [ ] T031 [US2] Implement minimal `FlowRunnerService` stub (single echo / static reply) in `services/flow-engine/src/engine/flow-runner.service.ts` triggered after ingest
- [ ] T032 [P] [US2] Create Fastify server entry `services/voice-gateway/src/index.ts` with WS route `/v1/voice/session` per `specs/001-omnichannel-ai-crm/contracts/voice-gateway-protocol.md`
- [ ] T033 [US2] Implement streaming pipeline skeleton `services/voice-gateway/src/pipeline/stt-tts-llm.ts` (Deepgram, ElevenLabs, LLM HTTP) with latency span logs per contract

**Checkpoint**: Text path end-to-end + voice gateway session handshake; constitution latency instrumentation hooks in place.

---

## Phase 5: User Story 3 — Visual flows, goals, and external actions (Priority: P3)

**Goal**: Published **DAG** flows, **Integration Proxy** HTTP execution, **agent_targets** updates from success nodes, React Flow editor.

**Independent Test**: Author graph → validate acyclic publish → run conversation hitting branch + HTTP action → target status updates in DB.

### Implementation

- [ ] T034 [P] [US3] Add entities `FlowDefinition`, `FlowPublish` in `services/api-gateway/src/modules/flows/entities/`
- [ ] T035 [US3] Implement DAG acyclic validation in `services/api-gateway/src/modules/flows/flow-validation.service.ts`
- [ ] T036 [US3] Implement `FlowsController` CRUD + publish in `services/api-gateway/src/modules/flows/flows.controller.ts` and `flows.service.ts`
- [ ] T037 [P] [US3] Implement internal `GET /internal/v1/flows/:publishId/resolve` in `services/api-gateway/src/internal/flows-resolve.internal.controller.ts` matching `specs/001-omnichannel-ai-crm/contracts/internal-service-apis.openapi.yaml`
- [ ] T038 [US3] Extend `FlowRunnerService` for node types (trigger, branch, message, wait, http action) in `services/flow-engine/src/engine/`
- [ ] T039 [P] [US3] Implement `POST /internal/v1/integrations/execute-http` in `services/integration-proxy/src/modules/http-execute/http-execute.controller.ts` with envelope decrypt from `integration_secrets`
- [ ] T040 [US3] Add `IntegrationProxyClient` in `services/flow-engine/src/clients/integration-proxy.client.ts` (service JWT + `X-Tenant-Id` + `X-Idempotency-Key`)
- [ ] T041 [US3] Implement goal registry + `POST /internal/v1/agent-targets` upsert in `services/flow-engine/src/goals/goal-registry.service.ts` and `services/api-gateway/src/internal/agent-targets.internal.controller.ts`
- [ ] T042 [P] [US3] Add React Flow editor `apps/web/src/app/(authenticated)/flows/[id]/editor.tsx` + save/publish actions calling api-gateway

**Checkpoint**: Full “brain” loop with external API action and persisted targets.

---

## Phase 6: User Story 4 — Calendar-aware scheduling (Priority: P4)

**Goal**: Google/Microsoft OAuth, stored refresh material, calendar reads/writes for flow tools.

**Independent Test**: OAuth sandbox → busy/free respected in proposed slots → token refresh without full re-consent in happy path.

### Implementation

- [ ] T043 [P] [US4] Add `CalendarModule` entities wiring `calendar_connections` in `services/api-gateway/src/modules/calendar/entities/calendar-connection.entity.ts`
- [ ] T044 [US4] Implement OAuth start/callback routes in `services/api-gateway/src/modules/calendar/oauth.controller.ts` storing ciphertext via `integration_secrets`
- [ ] T045 [US4] Implement calendar API execution + token refresh in `services/integration-proxy/src/modules/calendar/calendar.service.ts`
- [ ] T046 [US4] Expose calendar tool to engine via HTTP action convention or dedicated node handler in `services/flow-engine/src/tools/calendar-tool.ts`

**Checkpoint**: Scheduling flows can query/create calendar events with tenant isolation.

---

## Phase 7: User Story 5 — Unofficial messaging (Baileys) at scale (Priority: P5)

**Goal**: QR pairing UI, **whatsapp-worker** publishes canonical events, Redis-backed session isolation, pool-ready config.

**Independent Test**: Pair test account → inbound message becomes `MessageEvent` with correct `tenant_id`; two tenants concurrent sessions do not cross.

### Implementation

- [ ] T047 [P] [US5] Add worker entry `services/whatsapp-worker/src/index.ts` and config loader `services/whatsapp-worker/src/config.ts`
- [ ] T048 [US5] Implement Redis-backed Baileys auth store `services/whatsapp-worker/src/session/redis-auth-store.ts` (key prefix includes `tenant_id` + `connector_id`)
- [ ] T049 [US5] Implement QR linking flow service `services/whatsapp-worker/src/session/qr-link.service.ts` + pairing API handlers in `services/api-gateway/src/modules/channels/baileys-pairing.controller.ts`
- [ ] T050 [US5] Implement RabbitMQ publisher reusing contract validation `services/whatsapp-worker/src/publish/publisher.ts`
- [ ] T051 [US5] Add operator UI `apps/web/src/app/(authenticated)/channels/whatsapp-baileys/page.tsx` for QR display and session status
- [ ] T052 [US5] Document horizontal scaling and env vars in `services/whatsapp-worker/README.md` (worker pool, session affinity)

**Checkpoint**: Baileys path integrated with same bus contract as other channels.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Docs, observability, CI, quickstart validation

- [ ] T053 [P] Add root `README.md` linking `specs/001-omnichannel-ai-crm/quickstart.md` and service map from `plan.md`
- [ ] T054 [P] Add structured logging (e.g. pino) with `correlation_id` from `MessageEvent.trace` in all services under `services/*/src/infrastructure/logging/`
- [ ] T055 Execute smoke checklist from `specs/001-omnichannel-ai-crm/quickstart.md` and patch gaps
- [ ] T056 Add secret redaction in log serializers in each service `main.ts` bootstrap
- [ ] T057 [P] Add `.github/workflows/ci.yml` running `pnpm lint`, `pnpm test` (when present), and `migration:run` against ephemeral DB

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 → Phase 2 → Phases 3–7** (strict); **Phase 8** after desired user stories complete.

### User Story Dependencies

- **US1**: After Phase 2 only.
- **US2**: After Phase 2; benefits from US1 auth/UI but ingest can use service credentials for narrow tests.
- **US3**: After US2 stub runner + internal APIs exist (extends engine and portal).
- **US4**: After US3 Integration Proxy pattern (reuses secret execution).
- **US5**: After US2 bus contract + US1 tenant/channel model (connector rows).

### Parallel Opportunities

- **Phase 1**: T003 and T004 in parallel.
- **Phase 2**: T007, T008, T014, T015 in parallel after T006 started; T005 parallel with T006.
- **Within US1**: T018 and T019 in parallel.
- **Within US2**: T024, T030, T032 in parallel once entities designed; T032 with T033 parallel after T032 server exists.
- **Within US3**: T034, T037, T039, T042 in parallel after T035 schema stable.
- **Within US4**: T043 parallel with integration-proxy calendar module files.
- **Within US5**: T047 parallel with api-gateway pairing controller scaffolding.
- **Phase 8**: T053, T054, T057 in parallel.

---

## Parallel Example: User Story 2

```text
Parallel after T025–T026 design:
- T024 entities
- T032 Fastify voice-gateway scaffold
- T030 outbound internal controller
Then wire T027–T031 sequentially through flow-engine.
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Phase 1–2  
2. Complete Phase 3 (US1)  
3. **STOP** — demo dashboard + RLS CRM  

### Incremental Delivery

1. US1 → US2 (omnichannel + voice shell) → US3 (full DAG + integrations + targets) → US4 (calendar) → US5 (Baileys)

### Suggested MVP Scope

**Through T023** (end of Phase 3) for investor/internal demo of **multi-tenant CRM**; add US2 for **automation** demo.

---

## Notes

- **Task count**: **57** tasks total — **23 completed** (Phases 1–3 / MVP); **34** remain (US2–US5 + Polish).  
- **Per story**: US1: 6 done, US2: 10, US3: 9, US4: 4, US5: 6 (implementation tasks only).  
- **Format**: All lines use `- [ ]` / `- [x] Tnnn` with `[P]` and `[USn]` where required; descriptions include concrete paths.
