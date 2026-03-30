import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, type Channel } from 'amqplib';

export const CRM_EVENTS_EXCHANGE = 'crm.events';

type AmqpConnection = Awaited<ReturnType<typeof connect>>;

@Injectable()
export class RabbitService implements OnModuleInit, OnModuleDestroy {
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
      await ch.assertExchange(CRM_EVENTS_EXCHANGE, 'topic', { durable: true });
    } catch (e) {
      console.warn('[RabbitService] not connected (optional at boot):', (e as Error).message);
    }
  }

  async onModuleDestroy() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  async publishJson(routingKey: string, body: object) {
    if (!this.channel) return false;
    const buf = Buffer.from(JSON.stringify(body));
    return this.channel.publish(CRM_EVENTS_EXCHANGE, routingKey, buf, {
      persistent: true,
      contentType: 'application/json',
    });
  }
}
