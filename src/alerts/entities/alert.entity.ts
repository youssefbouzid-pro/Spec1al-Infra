import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  AlertSeverity,
  AlertStatus,
} from '../../common/enums/alert.enum';
import { AlertRule } from '../../alert-rules/entities/alert-rule.entity';

@Entity('alerts')
@Index('idx_alerts_rule_status', ['alertRuleId', 'status'])
@Index('idx_alerts_status_severity', ['status', 'severity'])
@Index('idx_alerts_created_at', ['createdAt'])
export class Alert {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'varchar', length: 500 })
  message: string;

  @Column({ type: 'enum', enum: AlertSeverity })
  severity: AlertSeverity;

  @Column({
    type: 'enum',
    enum: AlertStatus,
    default: AlertStatus.ACTIVE,
  })
  status: AlertStatus;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @Column({
    name: 'acknowledged_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  acknowledgedAt: Date | null;

  @Column({
    name: 'resolved_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  resolvedAt: Date | null;

  @ManyToOne(() => AlertRule, (alertRule) => alertRule.alerts, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'alert_rule_id' })
  alertRule: AlertRule;

  @Column({ name: 'alert_rule_id', type: 'int' })
  alertRuleId: number;
}
