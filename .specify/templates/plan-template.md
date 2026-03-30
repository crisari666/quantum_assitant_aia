# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: [Primary: **TypeScript** on **Node.js** LTS (e.g. 22.x) for apps and services; shell YAML/JSON only for SpecKit and infra. Mark NEEDS CLARIFICATION if the feature introduces another runtime.]  
**Primary Dependencies**: [From spec/plan — e.g. **Next.js** (portal), **NestJS** (APIs/workers), **Fastify** (voice WS gateway if used), **React Flow** (DAG UI), client SDKs per integrations. Omit patch-only packages.]  
**Storage**: [Durable stores from spec entities and NFRs — e.g. **PostgreSQL** with **RLS**, **Redis** for ephemeral state, object storage, or N/A]  
**Testing**: [Unit/integration/contract approach — e.g. **Vitest** or **Jest**, **Supertest**, **Pact**, **Testcontainers**, **k6**. Tie critical paths to spec acceptance scenarios.]  
**Target Platform**: [e.g. **Linux** containers (Kubernetes or Docker Compose), HTTPS ingress; **browser** for Next.js; no iOS/Android unless the spec explicitly adds them]  
**Project Type**: [e.g. **pnpm** (+ Turbo/Nx) **monorepo**: `apps/web` + `services/*`; or a slim **NestJS API + Next.js** split per plan.md]  
**Performance Goals**: [Quantitative targets from spec success criteria and constitution — e.g. API p95 latency, voice/STT-TTS budgets, throughput, concurrent sessions]  
**Constraints**: [Non-functional rules — e.g. multi-tenant isolation, max payload size, offline mode, compliance, event delivery semantics]  
**Scale/Scope**: [Volume and surface from spec — e.g. tenants, concurrent users, regions, screens/modules, integration count]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify against `.specify/memory/constitution.md` (Quantum Assistant):

- **Multi-tenant & RLS**: New or changed PostgreSQL data paths include RLS design and tests; no cross-tenant
  access without documented bypass.
- **Voice latency**: STT/TTS loop changes state how <100ms budget is preserved or justify in Complexity
  Tracking with evidence.
- **DAG flows**: Flow changes stay acyclic, versioned/validated as appropriate; no unbounded ad-hoc branching
  where a DAG extension is required.
- **Stack**: Next.js, NestJS, PostgreSQL, Redis, RabbitMQ only unless exception is recorded in Complexity
  Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
# [REMOVE IF UNUSED] Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# [REMOVE IF UNUSED] Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# [REMOVE IF UNUSED] Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure: feature modules, UI flows, platform tests]
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
