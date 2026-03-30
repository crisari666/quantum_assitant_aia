import Fastify from 'fastify';
import websocket from '@fastify/websocket';

async function main() {
  const app = Fastify({ logger: true });
  await app.register(websocket);

  app.get('/health', async () => ({ status: 'ok', service: 'voice-gateway' }));

  app.get('/v1/voice/session', { websocket: true }, (connection, _req) => {
    const socket = connection.socket;
    socket.send(
      JSON.stringify({
        v: 1,
        type: 'session.ready',
        seq: 0,
        payload: {
          session_id: crypto.randomUUID(),
          capabilities: ['stt', 'llm', 'tts'],
        },
      }),
    );
    socket.on('message', (raw: Buffer | ArrayBuffer | Buffer[]) => {
      app.log.info({ msg: 'voice frame', raw: String(raw).slice(0, 120) });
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
