import { Module } from '@nestjs/common';
import { RabbitModule } from '../../infrastructure/rabbitmq/rabbit.module';
import { OutboundInternalController } from './outbound.internal.controller';
import { OutboundService } from './outbound.service';

@Module({
  imports: [RabbitModule],
  controllers: [OutboundInternalController],
  providers: [OutboundService],
})
export class OutboundModule {}
