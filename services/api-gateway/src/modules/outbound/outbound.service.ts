import { Injectable, Logger } from '@nestjs/common';
import { RabbitService } from '../../infrastructure/rabbitmq/rabbit.service';

const ROUTING_KEY = 'outbound.message.request';

export type TextDispatchPayload = {
  tenant_id: string;
  channel_connector_id: string;
  external_thread_id: string;
  text: string;
};

@Injectable()
export class OutboundService {
  private readonly log = new Logger(OutboundService.name);

  constructor(private readonly rabbit: RabbitService) {}

  queueTextReply(payload: TextDispatchPayload): { queued: boolean } {
    const body = {
      schema_version: '1.0.0',
      ...payload,
      requested_at: new Date().toISOString(),
    };
    const ok = this.rabbit.publishJson(ROUTING_KEY, body);
    if (!ok) {
      this.log.warn({ payload }, 'outbound queue skipped: RabbitMQ unavailable');
    }
    return { queued: !!ok };
  }
}
