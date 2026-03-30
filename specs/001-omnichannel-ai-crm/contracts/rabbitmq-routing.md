# RabbitMQ routing contract

**Exchange**: `crm.events` (type: **topic**, durable).  
**Payload**: JSON bodies validated against schemas in this directory (minimum: `message-event.schema.json`).

## Routing keys (v1)

| Routing key | Producer | Consumer | Body schema |
|-------------|----------|----------|-------------|
| `channel.message.ingested` | WhatsApp Worker, Twilio adapter, Web chat ingress | Flow Engine (and Main API logger) | `message-event.schema.json` |
| `flow.run.dispatch` | Main API / scheduler | Flow Engine | TBD OpenAPI `FlowRunRequest` |
| `outbound.message.request` | Flow Engine | Main API or Outbound dispatcher | TBD |
| `agent.target.updated` | Flow Engine | Main API projection worker | TBD |

## Delivery rules

- **Persistent** messages; **mandatory** flag optional per topology.
- Consumers **ACK** only after durable side effects (or after writing idempotency key).
- **DLQ**: `crm.events.dlq` with `x-dead-letter-routing-key` mapping for poison messages.

## Versioning

Bump `schema_version` inside JSON payloads when breaking; support **n** and **n-1** consumers during rollout.
