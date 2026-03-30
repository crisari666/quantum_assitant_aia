import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { IntegrationSecret } from './integration-secret.entity';

@Entity({ name: 'calendar_connections' })
export class CalendarConnection {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @Column({ type: 'varchar' })
  provider!: string;

  @Column({ name: 'secret_id', type: 'uuid' })
  secretId!: string;

  @ManyToOne(() => IntegrationSecret, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'secret_id' })
  secret!: IntegrationSecret;

  @Column({ name: 'account_hint', type: 'varchar', nullable: true })
  accountHint!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
