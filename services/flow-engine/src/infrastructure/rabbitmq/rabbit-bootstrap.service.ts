import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, type Channel } from 'amqplib';

const EXCHANGE = 'crm.events';

type AmqpConnection = Awaited<ReturnType<typeof connect>>;

@Injectable()
export class RabbitBootstrapService implements OnModuleInit, OnModuleDestroy {
  private connection: AmqpConnection | null = null;
  private channel: Channel | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const url = this.config.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672');
    try {
      const conn = await connect(url);
      this.connection = conn;
      const ch = await conn.createChannel();
      this.channel = ch;
      await ch.assertExchange(EXCHANGE, 'topic', { durable: true });
      const q = await ch.assertQueue('crm.flow-engine.message-ingested', { durable: true });
      await ch.bindQueue(q.queue, EXCHANGE, 'channel.message.ingested');
      await ch.consume(q.queue, (msg) => {
        if (msg) {
          console.log('[flow-engine] message received', msg.content.toString().slice(0, 200));
          ch.ack(msg);
        }
      });
    } catch (e) {
      console.warn('[flow-engine] RabbitMQ optional at boot:', (e as Error).message);
    }
  }

  async onModuleDestroy() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }
}
