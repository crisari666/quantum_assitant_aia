import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { RedisModule } from './infrastructure/redis/redis.module';
import { RabbitModule } from './infrastructure/rabbitmq/rabbit.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), RedisModule, RabbitModule],
  controllers: [HealthController],
})
export class AppModule {}
