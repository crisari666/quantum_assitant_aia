# Voice Gateway WebSocket protocol (v0)

**Transport**: WebSocket (TLS at edge). **Server**: `services/voice-gateway` (Fastify).  
**Goal**: Stream audio **in** and **out** while coordinating **STT**, **LLM**, and **TTS** with overlapping I/O.

## Session lifecycle

1. Client (telephony media bridge or browser) opens `wss://.../v1/voice/session`.
2. Server responds with `session.ready` (see frames below).
3. Bidirectional binary/text frames until `session.end`.

## Frame envelope (JSON control)

All control messages are UTF-8 JSON with:

```json
{
  "v": 1,
  "type": "string",
  "seq": 0,
  "payload": {}
}
```

- `seq` monotonic per direction for ordering diagnostics.

## Client → Server

| type | payload | Notes |
|------|---------|--------|
| `auth` | `{ "call_id": "uuid", "token": "jwt" }` | Validates tenant + connector; issues internal session id. |
| `audio.chunk` | `{ "encoding": "pcm_s16le", "sample_rate": 16000, "chunk_b64": "..." }` | Streaming mic/telephony audio. |
| `audio.end_utterance` | `{}` | Optional VAD hint. |
| `barge_in` | `{}` | Cancel current TTS playback server-side. |

## Server → Client

| type | payload | Notes |
|------|---------|--------|
| `session.ready` | `{ "session_id": "uuid", "capabilities": ["stt","llm","tts"] }` | |
| `transcript.partial` | `{ "text": "..." }` | From STT stream. |
| `transcript.final` | `{ "text": "..." }` | Committed utterance. |
| `assistant.text.delta` | `{ "text": "..." }` | LLM token stream (optional to client). |
| `audio.chunk` | `{ "encoding": "pcm_s16le", "sample_rate": 24000, "chunk_b64": "..." }` | TTS stream. |
| `error` | `{ "code": "string", "message": "string", "retryable": true }` | |
| `session.end` | `{ "reason": "completed" \| "error" }` | |

## Latency measurement hooks

- Server emits internal spans: `stt_first_partial`, `stt_final`, `llm_first_token`, `tts_first_audio`.
- Product SLO: segment **STT→TTS audio first byte** tracked per session; constitution **<100ms** applies to
  **STT/TTS bridge** segments in isolation (see `research.md`).

## Security

- **JWT** includes `tenant_id`, `channel_connector_id`, `call_id` claims; gateway rejects mismatched routing.
- No secrets for Deepgram/ElevenLabs in client frames; gateway loads from env/KMS.
