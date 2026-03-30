import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FlowRabbitService } from './flow-rabbit.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [FlowRabbitService],
  exports: [FlowRabbitService],
})
export class RabbitModule {}
