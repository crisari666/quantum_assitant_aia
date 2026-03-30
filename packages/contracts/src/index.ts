import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(__dirname, '../schemas/message-event.schema.json');
export const messageEventSchema = JSON.parse(readFileSync(schemaPath, 'utf-8')) as object;

export type CanonicalMessageEvent = {
  schema_version: '1.0.0';
  event_id: string;
  occurred_at: string;
  tenant_id: string;
  channel_connector_id: string;
  conversation: {
    external_thread_id: string;
    conversation_id?: string;
  };
  payload: {
    kind: 'text' | 'media' | 'voice_transcript' | 'system';
    text?: string;
    media?: Record<string, unknown>;
    locale?: string;
    raw_reference?: Record<string, unknown>;
  };
  trace?: {
    correlation_id?: string;
    parent_span_id?: string;
  };
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(s: unknown): s is string {
  return typeof s === 'string' && UUID_RE.test(s);
}

export function validateCanonicalMessageEvent(data: unknown): {
  ok: true;
  value: CanonicalMessageEvent;
} | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (data === null || typeof data !== 'object') {
    return { ok: false, errors: ['root must be object'] };
  }
  const o = data as Record<string, unknown>;
  if (o.schema_version !== '1.0.0') errors.push('schema_version must be 1.0.0');
  if (!isUuid(o.event_id)) errors.push('event_id must be uuid');
  if (typeof o.occurred_at !== 'string') errors.push('occurred_at must be string');
  if (!isUuid(o.tenant_id)) errors.push('tenant_id must be uuid');
  if (!isUuid(o.channel_connector_id)) errors.push('channel_connector_id must be uuid');
  if (o.conversation === null || typeof o.conversation !== 'object') {
    errors.push('conversation must be object');
  } else {
    const c = o.conversation as Record<string, unknown>;
    if (typeof c.external_thread_id !== 'string' || !c.external_thread_id) {
      errors.push('conversation.external_thread_id required');
    }
    if (c.conversation_id !== undefined && !isUuid(c.conversation_id)) {
      errors.push('conversation.conversation_id must be uuid');
    }
  }
  if (o.payload === null || typeof o.payload !== 'object') {
    errors.push('payload must be object');
  } else {
    const p = o.payload as Record<string, unknown>;
    const kinds = ['text', 'media', 'voice_transcript', 'system'];
    if (typeof p.kind !== 'string' || !kinds.includes(p.kind)) {
      errors.push('payload.kind invalid');
    }
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: data as CanonicalMessageEvent };
}
