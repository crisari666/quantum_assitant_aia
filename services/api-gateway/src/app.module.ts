import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController } from './health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { CrmModule } from './modules/crm/crm.module';
import { ChannelsModule } from './modules/channels/channels.module';
import { OutboundModule } from './modules/outbound/outbound.module';
import { InternalModule } from './internal/internal.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { RabbitModule } from './infrastructure/rabbitmq/rabbit.module';
import { Tenant } from './database/entities/tenant.entity';
import { TenantUser } from './database/entities/tenant-user.entity';
import { Lead } from './database/entities/lead.entity';
import { Contact } from './database/entities/contact.entity';
import { ChannelConnector } from './database/entities/channel-connector.entity';
import { Conversation } from './database/entities/conversation.entity';
import { ConversationEvent } from './database/entities/conversation-event.entity';
import { FlowDefinition } from './database/entities/flow-definition.entity';
import { FlowPublish } from './database/entities/flow-publish.entity';
import { IntegrationSecret } from './database/entities/integration-secret.entity';
import { CalendarConnection } from './database/entities/calendar-connection.entity';
import { AgentTarget } from './database/entities/agent-target.entity';

const entities = [
  Tenant,
  TenantUser,
  Lead,
  Contact,
  ChannelConnector,
  Conversation,
  ConversationEvent,
  FlowDefinition,
  FlowPublish,
  IntegrationSecret,
  CalendarConnection,
  AgentTarget,
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL', 'postgresql://quantum:quantum@localhost:5432/quantum'),
        entities,
        synchronize: false,
        logging: config.get<string>('TYPEORM_LOGGING', 'false') === 'true',
      }),
    }),
    RedisModule,
    RabbitModule,
    AuthModule,
    TenantsModule,
    CrmModule,
    ChannelsModule,
    InternalModule,
    OutboundModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
