import { Injectable, Logger } from '@nestjs/common';
import type { CanonicalMessageEvent } from '@quantum/contracts';
import { ApiGatewayClient } from '../clients/api-gateway.client';

@Injectable()
export class FlowRunnerService {
  private readonly log = new Logger(FlowRunnerService.name);

  constructor(private readonly api: ApiGatewayClient) {}

  async runAfterIngest(event: CanonicalMessageEvent): Promise<void> {
    const text =
      event.payload.kind === 'text' && typeof event.payload.text === 'string' ? event.payload.text : '';
    const reply = text ? `[echo] ${text}` : '[ack]';
    try {
      await this.api.dispatchTextReply({
        tenantId: event.tenant_id,
        channelConnectorId: event.channel_connector_id,
        externalThreadId: event.conversation.external_thread_id,
        text: reply,
      });
    } catch (e) {
      this.log.warn({ err: (e as Error).message }, 'flow runner outbound skipped');
    }
  }
}
