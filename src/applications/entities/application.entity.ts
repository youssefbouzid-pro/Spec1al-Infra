import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApplicationStatus } from '../../common/enums/application-status.enum';
import { Server } from '../../servers/entities/server.entity';
import { Environment } from '../../environments/entities/environment.entity';

@Entity('applications')
@Index('idx_applications_server_id', ['serverId'])
@Index('idx_applications_environment_id', ['environmentId'])
export class Application {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  version: string;

  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.STOPPED,
  })
  status: ApplicationStatus;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;

  @ManyToOne(() => Server, (server) => server.applications, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'server_id' })
  server: Server;

  @Column({ name: 'server_id', type: 'int' })
  serverId: number;

  @ManyToOne(() => Environment, (environment) => environment.applications, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'environment_id' })
  environment: Environment | null;

  @Column({ name: 'environment_id', type: 'int', nullable: true })
  environmentId: number | null;
}
