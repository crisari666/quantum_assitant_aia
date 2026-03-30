import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ApiGatewayClient {
  private readonly log = new Logger(ApiGatewayClient.name);

  constructor(private readonly config: ConfigService) {}

  private baseUrl(): string {
    return this.config.get<string>('API_GATEWAY_URL', 'http://127.0.0.1:4000').replace(/\/$/, '');
  }

  private secret(): string {
    return this.config.get<string>('INTERNAL_API_SECRET', '');
  }

  async appendConversationEvent(tenantId: string, messageEvent: unknown): Promise<{ conversationId: string }> {
    const res = await fetch(`${this.baseUrl()}/internal/v1/conversation-events/append`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.secret()}`,
        'X-Tenant-Id': tenantId,
      },
      body: JSON.stringify(messageEvent),
    });
    if (!res.ok) {
      const t = await res.text();
      this.log.error({ status: res.status, t }, 'append conversation event failed');
      throw new Error(`append failed: ${res.status}`);
    }
    return res.json() as Promise<{ conversationId: string }>;
  }

  async dispatchTextReply(input: {
    tenantId: string;
    channelConnectorId: string;
    externalThreadId: string;
    text: string;
  }): Promise<{ queued: boolean }> {
    const body = {
      tenant_id: input.tenantId,
      channel_connector_id: input.channelConnectorId,
      external_thread_id: input.externalThreadId,
      text: input.text,
    };
    const res = await fetch(`${this.baseUrl()}/internal/v1/outbound/text-dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.secret()}`,
        'X-Tenant-Id': input.tenantId,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const t = await res.text();
      this.log.error({ status: res.status, t }, 'outbound dispatch failed');
      throw new Error(`dispatch failed: ${res.status}`);
    }
    return res.json() as Promise<{ queued: boolean }>;
  }
}
