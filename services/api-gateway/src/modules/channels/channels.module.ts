import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChannelConnector } from '../../database/entities/channel-connector.entity';
import { RabbitModule } from '../../infrastructure/rabbitmq/rabbit.module';
import { ChannelEventsPublisher } from './channel-events.publisher';
import { WebhookController } from './webhook.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ChannelConnector]), RabbitModule],
  controllers: [WebhookController],
  providers: [ChannelEventsPublisher],
  exports: [ChannelEventsPublisher],
})
export class ChannelsModule {}
