import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiGatewayClient } from './clients/api-gateway.client';
import { MessageIngestedConsumer } from './consumers/message-ingested.consumer';
import { FlowRunnerService } from './engine/flow-runner.service';
import { RabbitModule } from './infrastructure/rabbitmq/rabbit.module';
import { RedisModule } from './infrastructure/redis/redis.module';

@Module({
  imports: [ConfigModule, RabbitModule, RedisModule],
  providers: [ApiGatewayClient, FlowRunnerService, MessageIngestedConsumer],
})
export class IngestModule {}
