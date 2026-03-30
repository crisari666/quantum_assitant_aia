import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { logLatencySpan, createPipelineSkeleton } from './pipeline/stt-tts-llm.js';

type ControlFrame = {
  v?: number;
  type?: string;
  seq?: number;
  payload?: Record<string, unknown>;
};

function parseFrame(raw: Buffer | ArrayBuffer | Buffer[]): ControlFrame | null {
  const text = Buffer.isBuffer(raw)
    ? raw.toString('utf-8')
    : Array.isArray(raw)
      ? Buffer.concat(raw).toString('utf-8')
      : Buffer.from(raw).toString('utf-8');
  try {
    return JSON.parse(text) as ControlFrame;
  } catch {
    return null;
  }
}

async function main() {
  const app = Fastify({ logger: true });
  await app.register(websocket);

  const pipelineEnv = {
    deepgramApiKey: process.env.DEEPGRAM_API_KEY,
    elevenLabsApiKey: process.env.ELEVENLABS_API_KEY,
    llmBaseUrl: process.env.LLM_HTTP_URL,
  };

  app.get('/health', async () => ({ status: 'ok', service: 'voice-gateway' }));

  app.get('/v1/voice/session', { websocket: true }, (connection, _req) => {
    const socket = connection.socket;
    let seqOut = 0;
    let authenticated = false;
    const pipeline = createPipelineSkeleton(pipelineEnv);

    const send = (type: string, payload: Record<string, unknown>) => {
      socket.send(
        JSON.stringify({
          v: 1,
          type,
          seq: seqOut++,
          payload,
        }),
      );
    };

    socket.on('message', (raw: Buffer | ArrayBuffer | Buffer[]) => {
      const frame = parseFrame(raw);
      if (!frame?.type) {
        send('error', { code: 'parse', message: 'invalid frame', retryable: true });
        return;
      }

      if (!authenticated) {
        if (frame.type !== 'auth') {
          send('error', { code: 'auth_required', message: 'send auth first', retryable: true });
          return;
        }
        const token =
          frame.payload && typeof frame.payload.token === 'string' ? frame.payload.token : '';
        if (!token) {
          send('error', { code: 'auth', message: 'missing token', retryable: false });
          return;
        }
        authenticated = true;
        send('session.ready', {
          session_id: crypto.randomUUID(),
          capabilities: ['stt', 'llm', 'tts'],
        });
        return;
      }

      if (frame.type === 'audio.chunk') {
        void pipeline.onAudioChunk(Buffer.alloc(0));
        logLatencySpan('stt_first_partial', { note: 'chunk received' });
        return;
      }

      if (frame.type === 'audio.end_utterance') {
        void pipeline.finalizeUtterance();
        return;
      }

      if (frame.type === 'barge_in') {
        app.log.info({ msg: 'barge_in' });
        return;
      }
    });
  });

  const port = Number(process.env.PORT ?? 4030);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`voice-gateway ws on ${port}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
