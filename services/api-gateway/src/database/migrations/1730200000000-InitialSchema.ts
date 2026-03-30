import { MigrationInterface, QueryRunner } from 'typeorm';

const DEMO_TENANT = '11111111-1111-4111-8111-111111111111';

export class Initial1730200000000 implements MigrationInterface {
  name = 'Initial1730200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

    await queryRunner.query(`
CREATE TABLE tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar NOT NULL,
  slug varchar NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  status varchar NOT NULL DEFAULT 'active'
);

CREATE TABLE tenant_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email varchar NOT NULL,
  password_hash varchar NOT NULL,
  role varchar NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, email)
);

CREATE TABLE channel_connectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type varchar NOT NULL,
  display_name varchar NOT NULL,
  config_json jsonb,
  status varchar NOT NULL DEFAULT 'disconnected',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  display_name varchar NOT NULL,
  phone varchar,
  email varchar,
  attributes jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  display_name varchar NOT NULL,
  phone varchar,
  email varchar,
  attributes jsonb,
  lead_status varchar,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE flow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name varchar NOT NULL,
  graph_json jsonb NOT NULL,
  version int NOT NULL DEFAULT 1,
  created_by uuid REFERENCES tenant_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE flow_publishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  flow_definition_id uuid NOT NULL REFERENCES flow_definitions(id) ON DELETE CASCADE,
  published_version int NOT NULL,
  trigger_config jsonb,
  published_at timestamptz NOT NULL DEFAULT now(),
  published_by uuid REFERENCES tenant_users(id) ON DELETE SET NULL
);

CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  channel_connector_id uuid NOT NULL REFERENCES channel_connectors(id) ON DELETE CASCADE,
  external_thread_id varchar NOT NULL,
  primary_contact_id uuid REFERENCES contacts(id) ON DELETE SET NULL,
  state_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, channel_connector_id, external_thread_id)
);

CREATE TABLE conversation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  direction varchar NOT NULL,
  canonical_payload jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE integration_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  kind varchar NOT NULL,
  ciphertext bytea NOT NULL,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE calendar_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  provider varchar NOT NULL,
  secret_id uuid NOT NULL REFERENCES integration_secrets(id) ON DELETE CASCADE,
  account_hint varchar,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE agent_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  flow_run_id uuid NOT NULL,
  target_key varchar NOT NULL,
  status varchar NOT NULL,
  metadata jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
`);

    const rlsTables = [
      'tenant_users',
      'channel_connectors',
      'contacts',
      'leads',
      'flow_definitions',
      'flow_publishes',
      'conversations',
      'conversation_events',
      'integration_secrets',
      'calendar_connections',
      'agent_targets',
    ];

    for (const t of rlsTables) {
      await queryRunner.query(`
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
CREATE POLICY ${t}_tenant_isolation ON ${t}
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
`);
    }

    await queryRunner.query(`
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY tenants_self ON tenants
  FOR ALL
  USING (id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
`);

    await queryRunner.query(`
INSERT INTO tenants (id, name, slug, status) VALUES
  ('${DEMO_TENANT}', 'Demo Org', 'demo', 'active');

INSERT INTO tenant_users (tenant_id, email, password_hash, role) VALUES
  (
    '${DEMO_TENANT}',
    'admin@demo.local',
    crypt('password', gen_salt('bf')),
    'owner'
  );
`);

    await queryRunner.query(`
GRANT USAGE ON SCHEMA public TO quantum_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO quantum_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO quantum_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO quantum_app;
`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS agent_targets CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS calendar_connections CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS integration_secrets CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS conversation_events CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS conversations CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS flow_publishes CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS flow_definitions CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS leads CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS contacts CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS channel_connectors CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tenant_users CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tenants CASCADE;`);
  }
}
