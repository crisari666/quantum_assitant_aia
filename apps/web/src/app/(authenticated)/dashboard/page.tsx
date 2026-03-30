'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGetLeads } from '@/lib/api';

type Lead = {
  id: string;
  displayName: string;
  email: string | null;
  leadStatus: string | null;
};

export default function DashboardPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('qa_token');
    if (!token) {
      setError('Not logged in');
      return;
    }
    apiGetLeads(token)
      .then(setLeads)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'));
  }, []);

  if (error === 'Not logged in') {
    return (
      <main>
        <p>Please <Link href="/login">login</Link>.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Leads</h1>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {leads && (
        <ul>
          {leads.length === 0 && <li>No leads yet.</li>}
          {leads.map((l) => (
            <li key={l.id}>
              {l.displayName} {l.email ? `<${l.email}>` : ''} — {l.leadStatus ?? '—'}
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link href="/login">Login</Link>
      </p>
    </main>
  );
}
