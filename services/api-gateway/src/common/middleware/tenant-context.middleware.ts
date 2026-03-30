/**
 * PostgreSQL RLS uses session GUC `app.tenant_id`. For role `quantum_app`, run
 * `SELECT set_config('app.tenant_id', $tenantId::text, true)` inside each request
 * transaction (pool-safe). JWT-derived tenant is attached on the request by
 * `TenantContextInterceptor` in `main.ts`.
 */
export const TENANT_RLS_IMPLEMENTATION_NOTE = true;
