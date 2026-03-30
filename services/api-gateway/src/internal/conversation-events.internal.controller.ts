import { Body, Controller, Headers, Post, UseGuards, BadRequestException } from '@nestjs/common';
import { InternalAuthGuard } from './internal-auth.guard';
import { ConversationEventsInternalService } from './conversation-events.internal.service';

@Controller('internal/v1/conversation-events')
@UseGuards(InternalAuthGuard)
export class ConversationEventsInternalController {
  constructor(private readonly conversationEvents: ConversationEventsInternalService) {}

  @Post('append')
  async append(
    @Headers('x-tenant-id') tenantHeader: string,
    @Body() body: unknown,
  ): Promise<{ conversationId: string }> {
    if (!tenantHeader || !/^[0-9a-f-]{36}$/i.test(tenantHeader)) {
      throw new BadRequestException('X-Tenant-Id must be a UUID');
    }
    return this.conversationEvents.appendFromMessageEvent(tenantHeader, body);
  }
}
