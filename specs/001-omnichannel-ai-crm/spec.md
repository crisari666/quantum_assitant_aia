# Feature Specification: Omnichannel AI CRM Platform

**Feature Branch**: `001-omnichannel-ai-crm`  
**Created**: 2026-03-29  
**Status**: Draft  
**Input**: User description: "Multi-tenant omnichannel CRM: AI voice and chat agents across WhatsApp Cloud and socket-based sessions, Twilio voice/SMS, web chat; visual DAG flows; calendar scheduling; third-party API tools; tenant isolation."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Isolated tenant workspace and lead memory (Priority: P1)

A business operator signs in to their organization’s workspace, reviews contacts and leads captured from
conversations, and confirms that no other organization’s data is visible or reachable through the product.

**Why this priority**: Without provable isolation and basic CRM records, the platform cannot safely serve
multiple customers or store conversation-derived data.

**Independent Test**: Create two organizations with separate operators; ingest sample conversations for each;
verify operators only see their own leads, flows, and integration settings.

**Acceptance Scenarios**:

1. **Given** two active tenants, **When** each operator lists leads and open tasks, **Then** results contain
   only records belonging to that tenant.
2. **Given** a conversation that captures name and intent, **When** the session is stored, **Then** a lead or
   contact record is created or updated under the correct tenant.

---

### User Story 2 - Omnichannel conversations and automation (Priority: P2)

An end-user messages a business through a supported channel (web chat, approved business messaging, or
voice). The system delivers the message into automation, runs the configured conversation logic, and sends an
appropriate reply on the same channel thread, preserving context across gaps between messages.

**Why this priority**: This is the core product loop: connect channels, understand messages, and respond with
guided or AI-assisted automation.

**Independent Test**: Connect a test channel; send inbound messages; observe normalized handling, flow
execution, and outbound replies without requiring calendar or unofficial messaging features.

**Acceptance Scenarios**:

1. **Given** a tenant with an active channel connector, **When** an end-user sends a text message, **Then** the
   platform records a single canonical conversation event and can route it to automation.
2. **Given** a published flow tied to a trigger, **When** the trigger fires, **Then** the end-user receives a
   channel-appropriate response consistent with the flow outcome (including declared fallback when a step
   fails).
3. **Given** a voice call on a supported telephony integration, **When** the caller speaks, **Then** the
   assistant produces spoken replies within the organization’s agreed real-time responsiveness budget for
   that environment.

---

### User Story 3 - Visual flows, goals, and external actions (Priority: P3)

A tenant author uses a visual builder to define a directed conversation flow with triggers (for example inbound
message, keyword, webhook, or schedule), conditional branches, and actions such as send message, wait, call an
HTTP endpoint, or invoke tools. They define business targets (for example “schedule a demo”) and observe
progress across multiple turns.

**Why this priority**: Differentiates scripted and goal-driven agents from a single static script and enables
inventory checks, custom APIs, and branching logic.

**Independent Test**: Author a minimal flow with a branch and an HTTP action using sample variables; run a
conversation that hits both branches and the external action; confirm target state updates.

**Acceptance Scenarios**:

1. **Given** a flow graph without cycles, **When** the tenant publishes it, **Then** validation rejects cyclic
   definitions before go-live.
2. **Given** a flow with an HTTP action and template variables from the conversation, **When** the action
   runs, **Then** the request uses tenant-scoped credentials and returns handling that follows success or
   configured fallback paths.
3. **Given** a defined target (for example confirm an appointment), **When** multiple user turns occur,
   **Then** the system exposes whether the target is pending, achieved, or abandoned for that conversation.

---

### User Story 4 - Calendar-aware scheduling (Priority: P4)

An end-user asks for a meeting; the assistant proposes times that reflect the business’s real availability.
The business connects Google or Microsoft calendars via consent; tokens stay valid without repeated manual
re-login under normal conditions.

**Why this priority**: High-value outcome that depends on OAuth and calendar correctness; separable from raw
messaging.

**Independent Test**: Connect a test calendar with known busy blocks; run a conversation requesting a
meeting; verify proposals only use free slots; wait through a token refresh window and repeat.

**Acceptance Scenarios**:

1. **Given** a connected calendar, **When** the user requests a meeting, **Then** at least one proposed slot
   lies in free time according to the connected calendar’s rules.
2. **Given** an expiring provider refresh token scenario covered by the provider, **When** automation needs
   calendar access, **Then** access continues without the tenant repeating full OAuth consent in typical
   operation.

---

### User Story 5 - Unofficial messaging account connection at scale (Priority: P5)

A tenant links a personal-style messaging account by scanning a QR code from the dashboard. The platform
maintains many such sessions concurrently through a pool of workers without cross-tenant leakage.

**Why this priority**: Delivers a specific go-to-market path and scale profile; can ship after official
channel automation is stable.

**Independent Test**: Complete QR linking in a sandbox; run concurrent sessions for multiple tenants; send
and receive messages; verify session count and isolation.

**Acceptance Scenarios**:

1. **Given** a tenant initiating unofficial account linking, **When** they complete QR authorization,
   **Then** inbound and outbound messages for that account map only to that tenant’s workspace.
2. **Given** a load profile defined for release (for example thousands of concurrent sessions), **When** the
   system operates at that profile, **Then** session health and message handling meet agreed availability
   targets without merging sessions across tenants.

---

### Edge Cases

- Third-party HTTP or calendar calls time out, return errors, or return shapes that do not match expectations.
- Automation receives empty, ambiguous, or policy-violating model outputs; fallback paths must run safely.
- Unofficial messaging sessions disconnect, are revoked, or hit provider rate limits; operators need visible
  status and recovery steps.
- Same person contacts a business through more than one channel; identity merge rules must be explicit to
  avoid duplicate or conflicting leads.
- Voice sessions with background noise, barge-in, or dropped audio; behavior should degrade predictably.
- Tenant rotates or revokes API secrets; in-flight flows must not leak old credentials in logs or outbound
  payloads.

## Requirements *(mandatory)*

### Constitution alignment *(reference)*

Feature delivery MUST remain consistent with `.specify/memory/constitution.md`: multi-tenant isolation with
PostgreSQL RLS, voice real-time latency expectations where applicable, DAG-based flow definitions for dynamic
automation, and the mandated product stack (Next.js, NestJS, PostgreSQL, Redis, RabbitMQ). Any planned
exception MUST be documented in the implementation plan’s Complexity Tracking.

### Functional Requirements

- **FR-001**: The system MUST enforce strict data and configuration isolation between tenants for CRM records,
  flows, connectors, secrets, and audit views.
- **FR-002**: Inbound messages from each supported channel MUST be normalized into a single canonical
  conversation event representation before automation consumes them.
- **FR-003**: The system MUST deliver outbound messages and voice audio to the correct channel, tenant, and
  conversation thread.
- **FR-004**: Tenants MUST be able to author, validate, publish, and version conversation flows as directed
  acyclic graphs with documented node categories (triggers, logic, actions).
- **FR-005**: Flows MUST support conditional branching based on variables and interpreted user intent where
  the product defines that capability.
- **FR-006**: Flows MUST support actions including send message, wait, call tenant-defined HTTP endpoints, and
  tool-style operations needed for scheduling and integrations.
- **FR-007**: The system MUST persist short-lived conversation and automation context so multi-step dialogs
  survive asynchronous gaps between inbound messages.
- **FR-008**: The system MUST support business “targets” or goals per conversation with explicit states
  (for example pending, completed, failed).
- **FR-009**: When an external call, model output, or tool step fails, the flow MUST follow tenant-configured
  fallback behavior and MUST NOT expose other tenants’ data in errors shown to end-users.
- **FR-010**: Tenant-provided API keys, tokens, and similar secrets MUST be stored encrypted and used only for
  that tenant’s automation.
- **FR-011**: Operators MUST have structured, step-level visibility into flow execution for support and
  compliance debugging.
- **FR-012**: The product MUST support calendar authorization for major providers used by businesses (Google
  and Microsoft) to read availability and create events according to tenant settings.
- **FR-013**: Calendar integrations MUST refresh access without requiring the tenant to repeat full consent
  in routine operation, within provider-imposed limits.
- **FR-014**: Tenants MUST be able to register custom HTTP endpoints and map conversation variables into
  requests and responses used by flows.
- **FR-015**: For unofficial messaging accounts, the system MUST offer a QR-driven linking experience and
  isolate sessions per tenant.
- **FR-016**: The platform MUST scale unofficial messaging sessions to the concurrent session target agreed
  for release using a distributed worker approach.
- **FR-017**: Voice conversations MUST use streaming speech recognition and synthesis with an orchestration
  loop that meets the product’s latency budget for conversational quality.

### Key Entities *(include if feature involves data)*

- **Tenant / Workspace**: The isolated business account; owns users, channels, flows, secrets, and CRM data.
- **Channel Connector**: Configuration for a specific channel instance (official messaging, telephony, web
  chat, unofficial messaging) under one tenant.
- **Canonical Message Event**: Normalized unit of inbound or outbound conversation activity.
- **Flow Definition**: Versioned DAG of nodes and edges, triggers, and published status.
- **Flow Run / Step Log**: Runtime instance of a flow with per-step outcomes for observability.
- **Target (Goal)**: Named outcome tracked across turns within a conversation.
- **Lead / Contact**: Person or account record derived from conversations and operator input.
- **Integration Secret**: Encrypted credential or token used for HTTP or calendar access.
- **Calendar Connection**: OAuth grant and metadata linking a tenant calendar to scheduling features.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In isolation certification, no cross-tenant read or control succeeds (100% of designed negative
  cases blocked).
- **SC-002**: For connected calendars in test fixtures, at least 98% of offered meeting proposals fall in
  provider-verified free intervals across a sampled audit set.
- **SC-003**: For a defined happy-path automation including an external data check, at least 95% of runs
  conclude with either the success path or an explicit fallback path (no silent stalls) under normal operating
  conditions.
- **SC-004**: Operators can reconstruct a customer’s automation path from logs within five minutes for 90% of
  sampled support tickets tied to flow behavior.
- **SC-005**: Voice pilot callers rate responsiveness as good or excellent for at least 80% of surveyed
  calls, aligned with the product’s conversational latency budget.

## Assumptions

- Tenants are responsible for complying with channel providers’ terms when using unofficial messaging
  connectivity; the product provides technical isolation and operator controls only.
- “Thousands” of concurrent unofficial sessions is a design-scale goal; exact numeric SLOs will be set with
  operations before general availability of that mode.
- Authentication for tenant operators (email, SSO, or social) follows standard B2B SaaS patterns; specifics
  are left to the implementation plan.
- Model provider choice and prompt safety policies are implementation details governed by plan-level design
  and organizational policy.
- Subordinate latency numbers (for example internal orchestration overhead under 100 milliseconds and full
  voice loop budgets) are detailed in planning and monitoring, not duplicated here as vendor-specific
  requirements.
