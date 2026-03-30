# Data Model: Omnichannel AI CRM Platform

**Branch**: `001-omnichannel-ai-crm` | **Date**: 2026-03-29  
**Store**: PostgreSQL (Main API ownership). **Redis**: see per-key patterns below (not tabular).

All **tenant-scoped** tables include `tenant_id uuid NOT NULL` referencing `tenants(id)` and **RLS** policies:
`tenant_id = current_setting('app.tenant_id')::uuid` (session GUC set by API after auth) or equivalent
**JWT claim** binding in Postgres 15+ RLS. **Service roles** used only with narrow policies and audit.

## Entity Relationship (summary)

```text
tenants 1──* tenant_users
tenants 1──* channel_connectors
tenants 1──* flow_definitions
tenants 1──* flow_publishes
tenants 1──* leads
tenants 1──* contacts
tenants 1──* conversations
tenants 1──* integration_secrets
tenants 1──* calendar_connections
tenants 1──* agent_targets
conversations 1──* conversation_events
flow_publishes 1──* flow_runs (runtime metadata mirror; heavy logs may be columnar/OLAP later)
```

## Tables

### `tenants`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| name          | text        | |
| slug          | text UNIQUE | |
| created_at    | timestamptz | |
| status        | text        | `active` / `suspended` |

**RLS**: Tenant row visible only to platform admin role or own tenant (if self-referential operator views).

### `tenant_users`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | → tenants |
| email         | citext      | unique per tenant |
| password_hash | text        | nullable if SSO later |
| role          | text        | `owner`, `agent`, `viewer` |
| created_at    | timestamptz | |

**RLS**: Rows for `tenant_id` match session tenant.

### `channel_connectors`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| type          | text        | `whatsapp_cloud`, `whatsapp_baileys`, `twilio_sms`, `twilio_voice`, `web_chat` |
| display_name  | text        | |
| config_json   | jsonb       | non-secret channel config (phone ids, webhook ids) |
| status        | text        | `connected`, `degraded`, `disconnected` |
| created_at    | timestamptz | |

**RLS**: By `tenant_id`. **No raw tokens** in `config_json` — use `integration_secrets` refs.

### `flow_definitions`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| name          | text        | |
| graph_json    | jsonb       | DAG: nodes[], edges[]; validated acyclic at API |
| version       | int         | monotonic per `id` or use immutable `id` per version row |
| created_by    | uuid FK     | → tenant_users |
| created_at    | timestamptz | |

**RLS**: By `tenant_id`. **Validation**: API rejects cycles; optional `CHECK` with extension or app-layer only.

### `flow_publishes`

| Column            | Type        | Notes |
|-------------------|-------------|--------|
| id                | uuid PK     | |
| tenant_id         | uuid FK     | |
| flow_definition_id| uuid FK     | |
| published_version | int         | |
| trigger_config    | jsonb       | maps triggers to entry nodes |
| published_at      | timestamptz | |
| published_by      | uuid FK     | |

**RLS**: By `tenant_id`.

### `conversations`

| Column          | Type        | Notes |
|-----------------|-------------|--------|
| id              | uuid PK     | |
| tenant_id       | uuid FK     | |
| channel_connector_id | uuid FK | |
| external_thread_id | text     | channel-native id |
| primary_contact_id | uuid FK nullable | → contacts |
| state_json      | jsonb       | summary snapshot for CRM |
| created_at      | timestamptz | |
| updated_at      | timestamptz | |

**RLS**: By `tenant_id`. **Unique**: `(tenant_id, channel_connector_id, external_thread_id)`.

### `conversation_events`

| Column           | Type        | Notes |
|------------------|-------------|--------|
| id               | uuid PK     | |
| tenant_id        | uuid FK     | denormalized for RLS |
| conversation_id  | uuid FK     | |
| direction        | text        | `inbound`, `outbound` |
| canonical_payload| jsonb       | aligns with `MessageEvent` contract |
| occurred_at      | timestamptz | |

**RLS**: By `tenant_id`.

### `contacts` / `leads`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| display_name  | text        | |
| phone         | text        | nullable, hashed index optional later |
| email         | citext      | nullable |
| attributes    | jsonb       | |
| lead_status   | text        | for leads funnel |
| created_at    | timestamptz | |

**RLS**: By `tenant_id`.

### `integration_secrets`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| kind          | text        | `http_credential`, `oauth_refresh`, `baileys_session_ref` |
| ciphertext    | bytea       | envelope-encrypted |
| metadata      | jsonb       | non-sensitive labels |
| created_at    | timestamptz | |

**RLS**: By `tenant_id`. **Read**: restricted role; Integration Proxy uses service path.

### `calendar_connections`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| provider      | text        | `google`, `microsoft` |
| secret_id     | uuid FK     | → integration_secrets |
| account_hint  | text        | email or display |
| created_at    | timestamptz | |

**RLS**: By `tenant_id`.

### `agent_targets`

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| conversation_id | uuid FK   | |
| flow_run_id   | uuid        | logical id from engine / or FK if `flow_runs` table added |
| target_key    | text        | e.g. `schedule_demo` |
| status        | text        | `pending`, `achieved`, `failed`, `abandoned` |
| metadata      | jsonb       | |
| updated_at    | timestamptz | |

**RLS**: By `tenant_id`. **Updated** when Flow Engine hits success-criteria node (via Main API).

### `flow_runs` (optional mirror for SQL analytics)

| Column        | Type        | Notes |
|---------------|-------------|--------|
| id            | uuid PK     | |
| tenant_id     | uuid FK     | |
| flow_publish_id | uuid FK   | |
| conversation_id | uuid FK   | |
| status        | text        | |
| started_at    | timestamptz | |
| completed_at  | timestamptz | |

**RLS**: By `tenant_id`. Step-level detail may stay in **object storage** or **columnar** store later; MVP can
use `jsonb` append-only `flow_run_steps`.

## Redis key patterns (ephemeral)

| Pattern | Owner | Purpose |
|---------|--------|---------|
| `ctx:{tenant_id}:{conversation_id}` | Flow Engine | Current node, variables, TTL |
| `baileys:{tenant_id}:{connector_id}` | WhatsApp Worker | Session material reference (not plaintext secrets if possible) |
| `voice:{call_id}` | Voice Gateway | Short-lived transcript buffer |
| `idempotency:{tenant_id}:{key}` | Any consumer | Dedup window for RabbitMQ retries |

## Migration & testing notes

- Every new tenant table: **ENABLE ROW LEVEL SECURITY**, **FORCE ROW LEVEL SECURITY** for table owner bypass
  prevention where applicable, policies `USING` + `WITH CHECK` on `tenant_id`.
- CI: **RLS tests** with two tenants swapping `app.tenant_id` and asserting zero leakage.
