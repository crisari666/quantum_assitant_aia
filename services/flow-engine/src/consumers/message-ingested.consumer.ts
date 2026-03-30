import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Channel, ConsumeMessage } from 'amqplib';
import type Redis from 'ioredis';
import { ApiGatewayClient } from '../clients/api-gateway.client';
import { FlowRunnerService } from '../engine/flow-runner.service';
import { FlowRabbitService } from '../infrastructure/rabbitmq/flow-rabbit.service';
import { REDIS } from '../infrastructure/redis/redis.module';

const DEDUPE_PREFIX = 'ingest:dedupe:';
const DEDUPE_TTL_SEC = 86_400;

@Injectable()
export class MessageIngestedConsumer implements OnModuleInit {
  private readonly log = new Logger(MessageIngestedConsumer.name);

  constructor(
    private readonly flowRabbit: FlowRabbitService,
    @Inject(REDIS) private readonly redis: Redis,
    private readonly api: ApiGatewayClient,
    private readonly flowRunner: FlowRunnerService,
  ) {}

  async onModuleInit() {
    await this.flowRabbit.consume((msg, ch) => this.handleMessage(msg, ch));
  }

  private async handleMessage(msg: ConsumeMessage, ch: Channel): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(msg.content.toString('utf-8'));
    } catch {
      this.log.warn('invalid JSON; ack');
      ch.ack(msg);
      return;
    }

    const { validateCanonicalMessageEvent } = await import('@quantum/contracts');
    const validated = validateCanonicalMessageEvent(parsed);
    if (!validated.ok) {
      this.log.warn({ errors: validated.errors }, 'schema validation failed; ack');
      ch.ack(msg);
      return;
    }

    const event = validated.value;
    const dedupeKey = `${DEDUPE_PREFIX}${event.event_id}`;
    try {
      const first = await this.redis.set(dedupeKey, '1', 'EX', DEDUPE_TTL_SEC, 'NX');
      if (first === null) {
        ch.ack(msg);
        return;
      }
    } catch (e) {
      this.log.warn({ err: (e as Error).message }, 'redis idempotency skipped');
    }

    try {
      await this.api.appendConversationEvent(event.tenant_id, event);
    } catch (e) {
      this.log.error({ err: (e as Error).message }, 'persist conversation event failed');
      ch.ack(msg);
      return;
    }

    try {
      await this.flowRunner.runAfterIngest(event);
    } catch (e) {
      this.log.warn({ err: (e as Error).message }, 'flow runner failed');
    }

    ch.ack(msg);
  }
}
