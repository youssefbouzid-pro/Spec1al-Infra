import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  AlertSeverity,
  MetricType,
} from '../../common/enums/alert.enum';
import { Server } from '../../servers/entities/server.entity';
import { Alert } from '../../alerts/entities/alert.entity';

@Entity('alert_rules')
@Index('idx_alert_rules_server_metric', ['serverId', 'metricType', 'enabled'])
export class AlertRule {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ name: 'metric_type', type: 'enum', enum: MetricType })
  metricType: MetricType;

  @Column({ type: 'float' })
  threshold: number;

  @Column({ type: 'enum', enum: AlertSeverity, default: AlertSeverity.HIGH })
  severity: AlertSeverity;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;

  @ManyToOne(() => Server, (server) => server.alertRules, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'server_id' })
  server: Server;

  @Column({ name: 'server_id', type: 'int' })
  serverId: number;

  @OneToMany(() => Alert, (alert) => alert.alertRule)
  alerts: Alert[];
}
