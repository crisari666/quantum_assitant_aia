# Research: Omnichannel AI CRM Platform

**Branch**: `001-omnichannel-ai-crm` | **Date**: 2026-03-29  
**Purpose**: Resolve planning unknowns and record **Decision / Rationale / Alternatives** for the microservices
blueprint.

## 1. Internal synchronous API style (Main API ↔ Flow Engine ↔ Integration Proxy)

**Decision**: **HTTPS REST** with **mTLS or signed service JWT** on internal routes for v1; **OpenAPI** as
source of truth in `contracts/`. **gRPC** reserved for a later phase if profiling shows serialization or
fan-out bottlenecks.

**Rationale**: Uniform TypeScript stacks, easy debugging through gateways, and straightforward contract tests.
NestJS interoperates cleanly with REST controllers and guards.

**Alternatives considered**: gRPC everywhere (faster but higher tooling cost for web-aligned team); GraphQL
BFF (unnecessary for service mesh, not end-user flexible schema).

## 2. RabbitMQ topology and delivery semantics

**Decision**: **Topic exchange** `crm.events` with routing keys:

- `channel.message.ingested` — canonical inbound message after normalization (from workers / adapters).
- `flow.run.started` | `flow.run.step` | `flow.run.completed` | `flow.run.failed` — observability and async
  handoff (optional compacting to fewer keys in implementation).
- `outbound.dispatch.request` — Flow Engine requests channel send (consumed by Main API or a dedicated
  dispatcher service in later iteration).

**Queues**: Per-consumer **durable** queues with **dead-letter** exchanges; **at-least-once** delivery;
consumers **MUST** be idempotent on `(tenant_id, idempotency_key)`.

**Rationale**: Decouples bursty messaging traffic from API request threads; matches constitution event-driven
orchestration.

**Alternatives considered**: Kafka (stronger log retention; heavier ops for early stage); single queue per
tenant (explodes operational cardinality).

## 3. Secret storage (“Vault”)

**Decision**: **Phase 1**: Application-level **envelope encryption** (AES-256-GCM) with **master key** from
environment/KMS; ciphertext in PostgreSQL; **Integration Proxy** sole decryptor for outbound calls. **Phase 2**:
optional **HashiCorp Vault** or cloud KMS for key rotation and HSM-backed roots.

**Rationale**: Meets FR-010 without mandating Vault cluster on day one; clear migration path.

**Alternatives considered**: Plain Postgres bytea without envelope (rejected); only Vault (slows bootstrap).

## 4. Voice latency: constitution STT/TTS vs full turn (STT→LLM→TTS)

**Decision**: Treat **constitution** target as the **streaming audio bridge** (speech frames into STT and
audio out of TTS) measured in isolation. Treat **product** **sub-300ms** as **end-to-end turn** under pilot
conditions using **overlapped streaming** (partial transcripts, speculative LLM, chunked TTS). Document both in
dashboards.

**Rationale**: Aligns legal/constitutional guarantee on perceptual audio path with realistic LLM variability.

**Alternatives considered**: Single number for full loop (fails when LLM spikes); ignoring constitution segment
(rejected).

## 5. Target / goal persistence split

**Decision**: **Flow Engine** holds **in-memory or Redis-backed `goal_registry`** for hot execution (per
`flow_run_id`). **Main API** owns **`agent_targets`** (and history) in PostgreSQL; Flow Engine calls **internal
REST** or publishes **`agent.target.updated`** after success-criteria nodes. RLS on `agent_targets` by
`tenant_id`.

**Rationale**: Keeps OLTP and audit in one place; engine stays horizontally scalable.

**Alternatives considered**: Engine writes Postgres directly with service role (tighter coupling, harder to
audit API layer).

## 6. LLM provider

**Decision**: **Pluggable** provider interface in Flow Engine and Voice Gateway; default **OpenAI-compatible**
HTTP API (host configurable). Exact model and safety filters are **environment** concerns.

**Rationale**: Spec defers vendor; avoids lock-in in contracts.

**Alternatives considered**: Single hardcoded vendor (rejected for flexibility).

## 7. Monorepo tooling

**Decision**: **pnpm** workspaces + **Turbo** (or Nx) for build cache; shared `packages/contracts` generated
from JSON Schema / OpenAPI.

**Rationale**: Matches multi-service TypeScript reality; one CI pipeline.

**Alternatives considered**: Polyrepo (slower contract evolution for Spec Kit workflow).
