<!--
Sync Impact Report
- Version change: (template / unversioned placeholders) → 1.0.0
- Principles: Replaced all template placeholders with four named principles (no prior titles).
- Added sections: Platform Scope; Development Workflow & Quality Gates (filled from product/stack context).
- Removed sections: Fifth principle block (template had five; this project adopts four principles only).
- Templates: .specify/templates/plan-template.md ✅ updated | .specify/templates/spec-template.md ✅ updated |
  .specify/templates/tasks-template.md ✅ updated | .specify/templates/checklist-template.md ✅ updated |
  .specify/templates/commands/*.md — N/A (directory not present)
- Runtime docs: README.md ⚠ pending (file not found at repo root)
- Follow-up TODOs: None
-->

# Quantum Assistant Constitution

## Core Principles

### I. Security-First & Multi-Tenant Isolation

Every persistent path MUST enforce strict tenant isolation. PostgreSQL Row Level Security (RLS) MUST be enabled
for tenant-scoped tables; application code MUST NOT rely on ad-hoc `WHERE tenant_id` filters alone as the sole
control. Cross-tenant data access MUST be impossible under normal operation; privileged bypasses MUST be
documented, audited, and minimal. Rationale: A CRM for AI agents holds sensitive customer and conversation
data; a single query bug without RLS is a catastrophic data leak.

### II. Real-Time Voice Performance

Real-time voice orchestration (speech-to-text and text-to-speech loops on the hot path) MUST target end-to-end
latency under 100ms for the STT/TTS loop budget where the constitution applies, measured under agreed load and
deployment conditions. Designs that cannot meet this budget MUST be rejected or revised unless explicitly
justified in the plan’s Complexity Tracking with measured alternatives. Rationale: Conversational quality and
turn-taking degrade sharply when audio feedback exceeds human-perceptible delay.

### III. Flow Extensibility via DAG

Agent and automation flows MUST be modeled as a node-based Directed Acyclic Graph (DAG): nodes represent
steps or capabilities, edges represent allowed transitions. Flow definitions MUST remain acyclic; cycles MUST be
detected at validation or load time. New behaviors MUST extend via new nodes, composable subgraphs, or
versioned graph definitions rather than one-off hardcoded branches. Rationale: Predictable execution, safe
orchestration, and evolvable product behavior without unmaintainable `if` ladders.

### IV. Mandatory Technology Stack

The solution MUST use: **Next.js** for the web frontend, **NestJS** for the backend API and services,
**PostgreSQL** for durable persistence, **Redis** for ephemeral state (sessions, caches, rate limits, or voice
pipeline state as designed), and **RabbitMQ** for event-driven orchestration between components. Deviations
require explicit amendment to this constitution or an approved exception recorded in the feature plan’s
Complexity Tracking. Rationale: A single stack reduces operational sprawl and matches the intended real-time,
event-driven, multi-tenant architecture.

## Platform Scope

This project builds a **multi-tenant CRM** oriented toward **AI voice and chat agents**, including capabilities
to **schedule dates** (appointments, follow-ups, or calendar-linked CRM events as specified per feature).
Features MUST respect tenant boundaries, support agent-facing and operator-facing workflows as defined in
specifications, and align persistence and messaging with the stack in Principle IV.

## Development Workflow & Quality Gates

Plans MUST include a **Constitution Check** gate before Phase 0 research and again after Phase 1 design.
Pull requests MUST verify: RLS policies and tests for new tenant-scoped data; latency-sensitive paths
documented with measurement or profiling notes when touching voice pipelines; DAG changes validated for
acyclicity and versioning; event schemas and queue boundaries updated when RabbitMQ contracts change.
Complexity or stack exceptions MUST be listed in the plan’s Complexity Tracking table with justification.

## Governance

This constitution supersedes conflicting informal practices for this repository. **Amendments** require an
update to `.specify/memory/constitution.md`, a version bump per the policy below, and propagation to dependent
templates or docs when principles change. **Versioning**: MAJOR for backward-incompatible principle removals
or redefinitions; MINOR for new principles or materially expanded guidance; PATCH for clarifications and
non-semantic wording. **Compliance**: Reviewers MUST confirm constitution alignment for features touching data
access, voice real-time paths, flow definitions, or infrastructure choices. Use this file as the authoritative
reference for SpecKit plans and specifications.

**Version**: 1.0.0 | **Ratified**: 2026-03-29 | **Last Amended**: 2026-03-29
