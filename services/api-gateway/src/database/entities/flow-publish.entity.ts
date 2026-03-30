import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { FlowDefinition } from './flow-definition.entity';
import { TenantUser } from './tenant-user.entity';

@Entity({ name: 'flow_publishes' })
export class FlowPublish {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @Column({ name: 'flow_definition_id', type: 'uuid' })
  flowDefinitionId!: string;

  @ManyToOne(() => FlowDefinition, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flow_definition_id' })
  flowDefinition!: FlowDefinition;

  @Column({ name: 'published_version', type: 'int' })
  publishedVersion!: number;

  @Column({ name: 'trigger_config', type: 'jsonb', nullable: true })
  triggerConfig!: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'published_at', type: 'timestamptz' })
  publishedAt!: Date;

  @Column({ name: 'published_by', type: 'uuid', nullable: true })
  publishedById!: string | null;

  @ManyToOne(() => TenantUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'published_by' })
  publishedBy!: TenantUser | null;
}
