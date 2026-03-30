import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Tenant } from './entities/tenant.entity';
import { TenantUser } from './entities/tenant-user.entity';
import { Lead } from './entities/lead.entity';
import { Contact } from './entities/contact.entity';
import { ChannelConnector } from './entities/channel-connector.entity';
import { Conversation } from './entities/conversation.entity';
import { ConversationEvent } from './entities/conversation-event.entity';
import { FlowDefinition } from './entities/flow-definition.entity';
import { FlowPublish } from './entities/flow-publish.entity';
import { IntegrationSecret } from './entities/integration-secret.entity';
import { CalendarConnection } from './entities/calendar-connection.entity';
import { AgentTarget } from './entities/agent-target.entity';
import { Initial1730200000000 } from './migrations/1730200000000-InitialSchema';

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

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL ?? 'postgresql://quantum:quantum@localhost:5432/quantum',
  entities,
  migrations: [Initial1730200000000],
});
