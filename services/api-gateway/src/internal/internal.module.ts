import { Module } from '@nestjs/common';
import { ConversationEventsInternalController } from './conversation-events.internal.controller';
import { ConversationEventsInternalService } from './conversation-events.internal.service';

@Module({
  controllers: [ConversationEventsInternalController],
  providers: [ConversationEventsInternalService],
})
export class InternalModule {}
