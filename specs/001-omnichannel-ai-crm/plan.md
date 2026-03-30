# Implementation Plan: Omnichannel AI CRM Platform

**Branch**: `001-omnichannel-ai-crm` | **Date**: 2026-03-29 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-omnichannel-ai-crm/spec.md` plus formal microservices blueprint (decoupled services, RabbitMQ orchestration, multi-tenant data ownership).

## Summary

Deliver a **multi-tenant omnichannel AI CRM** as a **set of decoupled services** so channel failures (for example
unofficial messaging sockets) do not take down voice or the operator portal. **Durable truth** for tenants,
flows, leads, targets, and integration metadata lives in **PostgreSQL** behind the Main API with **RLS**.
**Ephemeral state** (conversation cursor, Baileys session handles, rate limits) lives in **Redis**. **RabbitMQ**
carries normalized **message and flow-run events** between channel workers and the **Flow Execution Engine**.
**Synchronous** calls serve dashboard and internal control planes (REST, optionally gRPC later). **Voice** uses a
dedicated **WebSocket gateway** optimized for streaming STT/TTS with an LLM orchestration loop meeting product
latency budgets. **Targets (goals)** are tracked in the Flow Engine’s runtime registry and **persisted** via the
Main API (`agent_targets` and related tables) when success criteria nodes complete.

## Technical Context

**Language/Version**: TypeScript on Node.js 22 LTS (align versions across services in repo root tooling).  
**Primary Dependencies**: Next.js (App Portal), NestJS (Main API, Flow Engine, Integration Proxy), Fastify
(Voice Gateway WebSocket), Baileys or equivalent for unofficial WhatsApp worker, React Flow (DAG editor),
Deepgram (streaming STT), ElevenLabs (streaming TTS), LLM provider per `research.md`.  
**Storage**: PostgreSQL 16+ (multi-tenant canonical store, RLS); Redis 7+ (conversation state, Baileys auth
material, short TTL caches).  
**Testing**: Jest/Vitest for unit; Supertest or Pact for HTTP contracts; Testcontainers or docker-compose for
integration; k6 or Artillery optional for voice/load paths.  
**Target Platform**: Linux containers (Kubernetes or equivalent) behind HTTPS ingress; internal mesh/VPC for
service-to-service traffic.  
**Project Type**: Multi-service backend + Next.js monorepo (or polyrepo with shared contracts package—default
monorepo in this plan).  
**Performance Goals**: Constitution-aligned **<100ms** budget on the **STT→TTS streaming bridge** segment;
**sub-300ms** target for **STT→LLM→TTS** full turn under agreed pilot conditions (see `research.md`); internal
orchestration overhead **<100ms** p95 for non-voice hop (spec NFR).  
**Constraints**: Strict **tenant isolation** (RLS + no cross-tenant cache keys); **DAG acyclicity** enforced at
publish; secrets never logged; RabbitMQ **at-least-once** consumption with idempotent handlers.  
**Scale/Scope**: Thousands of concurrent unofficial messaging sessions (design goal); horizontal scale for
stateless Flow Engine and Voice Gateway instances; partitioned WhatsApp workers.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify against `.specify/memory/constitution.md` (Quantum Assistant):

- **Multi-tenant & RLS**: All tenant-scoped tables in `data-model.md` list RLS intent and ownership; Flow Engine
  persists targets only through Main API or DB roles scoped to tenant. **Post-design**: schemas in
  `data-model.md` include RLS policy notes per entity.
- **Voice latency**: Voice Gateway section documents segmented latency (STT/TTS bridge vs full turn) and
  measurement approach. **Post-design**: `contracts/voice-gateway-protocol.md` defines streaming frames suitable
  for overlapping I/O; `research.md` records overlap strategy.
- **DAG flows**: Flow definitions stored as versioned graphs; validation before publish; Flow Engine interprets
  nodes without ad-hoc bypass. **Post-design**: `data-model.md` encodes `flow_definitions` graph JSON and
  versioning; contracts describe `flow.run.*` events.
- **Stack**: Next.js, NestJS, PostgreSQL, Redis, RabbitMQ are primary. **Exceptions** documented in **Complexity
  Tracking** (Fastify Voice Gateway; Node Baileys worker). **Post-design**: no additional stack violations
  introduced without a new row in Complexity Tracking.

### Post-Phase 1 re-check (completed 2026-03-29)

- **RLS**: `data-model.md` marks tenant-scoped tables and session GUC policy pattern; migration tasks must add
  policies before any production data.
- **Voice**: `contracts/voice-gateway-protocol.md` defines streaming frames and latency span names; `research.md`
  separates STT/TTS bridge vs full-turn SLO.
- **DAG**: Flow storage and validation remain in Main API; engine consumes immutable publish snapshots via
  internal API contract.
- **Events**: `contracts/rabbitmq-routing.md` and `message-event.schema.json` bound the WhatsApp Worker → Flow
  Engine boundary; idempotency required on consumers.

## Project Structure

### Documentation (this feature)

```text
specs/001-omnichannel-ai-crm/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1
└── tasks.md             # Phase 2 (/speckit.tasks — not created here)
```

### Source Code (repository root)

```text
apps/
└── web/                          # Next.js: dashboard, React Flow builder, QR pairing UI

services/
├── api-gateway/                  # NestJS: auth, tenant CRUD, flows CRUD, leads, agent_targets API
├── flow-engine/                  # NestJS stateless workers: DAG interpreter, goal_registry runtime
├── integration-proxy/            # NestJS: signed internal API to run tenant HTTP/calendar calls with vault
├── whatsapp-worker/              # Node.js: Baileys (or split pool); emits RabbitMQ message events
└── voice-gateway/                # Fastify + WS: Deepgram + ElevenLabs + LLM loop

packages/
└── contracts/                    # Optional: generated types from specs/.../contracts (OpenAPI/JSON Schema)

infra/
├── docker-compose.yml            # Local Postgres, Redis, RabbitMQ, optional mock LLM
└── k8s/                          # Helm/manifests (future)

tests/
├── contract/                     # Pact / schema validation against contracts/
└── integration/                  # Cross-service scenarios
```

**Structure Decision**: **Monorepo** under `apps/web` + `services/*` keeps shared **contracts** and **RLS
migrations** coherent. The **WhatsApp Worker** and **Voice Gateway** are **separate deployables** so socket and
audio workloads crash-isolate from the Main API. The **Integration Proxy** is the **only** service that resolves
raw tenant secrets for outbound HTTP, shrinking blast radius versus embedding secret decryption in the Flow
Engine.

## Complexity Tracking

> **Constitution Check exceptions (approved for this feature)**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Voice Gateway uses **Fastify** (not NestJS) | Lowest overhead WebSocket + streaming I/O for STT/TTS pipes;
  avoids NestJS HTTP stack on hot audio path. | NestJS-only voice would add latency and complexity bridging to
  WS streaming libraries; team standard is dedicated thin gateway. |
| **WhatsApp Worker** is plain **Node.js** (Baileys) | Baileys ecosystem and process model map to a focused
  worker pool; isolates crashes from CRM API. | Folding into NestJS couples lifecycle/restarts to API deploys and
  increases blast radius. |
