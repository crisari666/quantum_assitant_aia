import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { ChannelConnector } from './channel-connector.entity';
import { Contact } from './contact.entity';

@Entity({ name: 'conversations' })
@Unique(['tenantId', 'channelConnectorId', 'externalThreadId'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @Column({ name: 'channel_connector_id', type: 'uuid' })
  channelConnectorId!: string;

  @ManyToOne(() => ChannelConnector, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'channel_connector_id' })
  channelConnector!: ChannelConnector;

  @Column({ name: 'external_thread_id', type: 'varchar' })
  externalThreadId!: string;

  @Column({ name: 'primary_contact_id', type: 'uuid', nullable: true })
  primaryContactId!: string | null;

  @ManyToOne(() => Contact, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'primary_contact_id' })
  primaryContact!: Contact | null;

  @Column({ name: 'state_json', type: 'jsonb', nullable: true })
  stateJson!: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
