-- Runtime role: subject to RLS (not superuser). Migrations use quantum user in dev; see README.
CREATE ROLE quantum_app LOGIN PASSWORD 'quantum' NOSUPERUSER INHERIT;
GRANT CONNECT ON DATABASE quantum TO quantum_app;
GRANT USAGE ON SCHEMA public TO quantum_app;
-- After tables exist, grant DML (handled by migration or manual GRANT for production splits).
