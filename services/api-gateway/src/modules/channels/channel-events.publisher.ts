import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RabbitService } from '../../infrastructure/rabbitmq/rabbit.service';
import { getMessageEventValidator } from '../../common/validation/message-event-ajv';

const ROUTING_KEY = 'channel.message.ingested';

@Injectable()
export class ChannelEventsPublisher {
  private readonly log = new Logger(ChannelEventsPublisher.name);

  constructor(private readonly rabbit: RabbitService) {}

  publishIngested(event: unknown): boolean {
    const validate = getMessageEventValidator();
    if (!validate(event)) {
      this.log.warn({ errors: validate.errors }, 'reject publish: invalid message event');
      return false;
    }
    const ok = this.rabbit.publishJson(ROUTING_KEY, event as object);
    if (!ok) {
      this.log.warn('RabbitMQ unavailable; message not published');
    }
    return !!ok;
  }

  buildSyntheticEvent(input: {
    tenantId: string;
    channelConnectorId: string;
    externalThreadId: string;
    text?: string;
    kind?: 'text' | 'media' | 'voice_transcript' | 'system';
  }) {
    const kind = input.kind ?? 'text';
    return {
      schema_version: '1.0.0',
      event_id: randomUUID(),
      occurred_at: new Date().toISOString(),
      tenant_id: input.tenantId,
      channel_connector_id: input.channelConnectorId,
      conversation: { external_thread_id: input.externalThreadId },
      payload: {
        kind,
        ...(kind === 'text' && input.text !== undefined ? { text: input.text } : {}),
      },
      trace: { correlation_id: randomUUID() },
    };
  }
}
