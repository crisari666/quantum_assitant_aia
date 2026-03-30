import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, type Channel, type ConsumeMessage } from 'amqplib';

const EXCHANGE = 'crm.events';
const QUEUE = 'crm.flow-engine.message-ingested';
const ROUTING_KEY = 'channel.message.ingested';

type AmqpConnection = Awaited<ReturnType<typeof connect>>;

@Injectable()
export class FlowRabbitService implements OnModuleInit, OnModuleDestroy {
  private connection: AmqpConnection | null = null;
  private channel: Channel | null = null;
  private queueName: string | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const url = this.config.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672');
    try {
      const conn = await connect(url);
      this.connection = conn;
      const ch = await conn.createChannel();
      this.channel = ch;
      await ch.assertExchange(EXCHANGE, 'topic', { durable: true });
      const q = await ch.assertQueue(QUEUE, { durable: true });
      await ch.bindQueue(q.queue, EXCHANGE, ROUTING_KEY);
      this.queueName = q.queue;
    } catch (e) {
      console.warn('[flow-engine] RabbitMQ optional at boot:', (e as Error).message);
    }
  }

  async onModuleDestroy() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  getChannel(): Channel | null {
    return this.channel;
  }

  async consume(
    handler: (msg: ConsumeMessage, ch: Channel) => void | Promise<void>,
  ): Promise<void> {
    const ch = this.channel;
    const qn = this.queueName;
    if (!ch || !qn) return;
    await ch.consume(qn, (msg) => {
      if (msg) void handler(msg, ch);
    });
  }
}
