import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { getMessageEventValidator } from '../common/validation/message-event-ajv';
import { Conversation } from '../database/entities/conversation.entity';
import { ConversationEvent } from '../database/entities/conversation-event.entity';

type MessageEventShape = {
  tenant_id: string;
  channel_connector_id: string;
  conversation: { external_thread_id: string };
  occurred_at: string;
};

@Injectable()
export class ConversationEventsInternalService {
  constructor(private readonly dataSource: DataSource) {}

  async appendFromMessageEvent(tenantId: string, raw: unknown): Promise<{ conversationId: string }> {
    const validate = getMessageEventValidator();
    if (!validate(raw)) {
      throw new BadRequestException({
        message: 'invalid message event',
        errors: validate.errors?.map((e) => `${e.instancePath} ${e.message}`) ?? [],
      });
    }
    const event = raw as MessageEventShape;
    if (event.tenant_id !== tenantId) {
      throw new BadRequestException('tenant_id mismatch');
    }
    return this.dataSource.transaction(async (em) => {
      await em.query(`SELECT set_config('app.tenant_id', $1, true)`, [tenantId]);
      const convRepo = em.getRepository(Conversation);
      let conv = await convRepo.findOne({
        where: {
          tenantId,
          channelConnectorId: event.channel_connector_id,
          externalThreadId: event.conversation.external_thread_id,
        },
      });
      if (!conv) {
        conv = convRepo.create({
          tenantId,
          channelConnectorId: event.channel_connector_id,
          externalThreadId: event.conversation.external_thread_id,
          primaryContactId: null,
          stateJson: null,
        });
        await convRepo.save(conv);
      }
      const evRepo = em.getRepository(ConversationEvent);
      await evRepo.save(
        evRepo.create({
          tenantId,
          conversationId: conv.id,
          direction: 'inbound',
          canonicalPayload: raw as Record<string, unknown>,
          occurredAt: new Date(event.occurred_at),
        }),
      );
      return { conversationId: conv.id };
    });
  }
}
