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
  ConnectionStatus,
  ServerStatus,
} from '../../common/enums/server-status.enum';
import { Project } from '../../projects/entities/project.entity';
import { Application } from '../../applications/entities/application.entity';
import { Metric } from '../../monitoring/entities/metric.entity';
import { AlertRule } from '../../alert-rules/entities/alert-rule.entity';

@Entity('servers')
@Index('idx_servers_project_id', ['projectId'])
@Index('idx_servers_status', ['status'])
export class Server {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  provider: string;

  @Column({ type: 'varchar', length: 100 })
  region: string;

  @Column({ type: 'int', unsigned: true })
  cpu: number;

  @Column({ type: 'int', unsigned: true })
  ram: number;

  @Column({ type: 'int', unsigned: true })
  storage: number;

  @Column({ type: 'varchar', length: 45 })
  ip: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  hostname: string | null;

  @Column({ name: 'public_ip', type: 'varchar', length: 45, nullable: true })
  publicIp: string | null;

  @Column({ name: 'private_ip', type: 'varchar', length: 45, nullable: true })
  privateIp: string | null;

  @Column({ name: 'ssh_port', type: 'int', unsigned: true, default: 22 })
  sshPort: number;

  @Column({
    type: 'enum',
    enum: ServerStatus,
    default: ServerStatus.UNKNOWN,
  })
  status: ServerStatus;

  @Column({
    name: 'connection_status',
    type: 'enum',
    enum: ConnectionStatus,
    default: ConnectionStatus.UNKNOWN,
  })
  connectionStatus: ConnectionStatus;

  @Column({ name: 'last_seen_at', type: 'datetime', precision: 6, nullable: true })
  lastSeenAt: Date | null;

  @Column({
    name: 'agent_identifier',
    type: 'varchar',
    length: 64,
    unique: true,
    nullable: true,
  })
  agentIdentifier: string | null;

  @Column({
    name: 'agent_token_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  agentTokenHash: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;

  @ManyToOne(() => Project, (project) => project.servers, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'project_id', type: 'int' })
  projectId: number;

  @OneToMany(() => Application, (application) => application.server)
  applications: Application[];

  @OneToMany(() => Metric, (metric) => metric.server)
  metrics: Metric[];

  @OneToMany(() => AlertRule, (alertRule) => alertRule.server)
  alertRules: AlertRule[];
}
