import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Server } from '../../servers/entities/server.entity';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('metrics')
@Index('idx_metrics_server_timestamp', ['serverId', 'timestamp'])
@Index('idx_metrics_timestamp', ['timestamp'])
export class Metric {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({
    name: 'cpu_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: new DecimalTransformer(),
  })
  cpuUsage: number;

  @Column({
    name: 'ram_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: new DecimalTransformer(),
  })
  ramUsage: number;

  @Column({ name: 'is_up', type: 'boolean', default: true })
  isUp: boolean;

  @Column({ type: 'datetime', precision: 6 })
  timestamp: Date;

  @ManyToOne(() => Server, (server) => server.metrics, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'server_id' })
  server: Server;

  @Column({ name: 'server_id', type: 'int' })
  serverId: number;
}
