import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RabbitBootstrapService } from './rabbit-bootstrap.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [RabbitBootstrapService],
})
export class RabbitModule {}
