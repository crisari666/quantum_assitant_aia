const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function apiLogin(email: string, password: string, tenantSlug: string) {
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, tenantSlug }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || res.statusText);
  }
  return res.json() as Promise<{ access_token: string }>;
}

export async function apiGetLeads(token: string) {
  const res = await fetch(`${base}/crm/leads`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<
    Array<{
      id: string;
      displayName: string;
      email: string | null;
      leadStatus: string | null;
    }>
  >;
}
