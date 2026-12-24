import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { EnvironmentType } from '../../common/enums/environment-type.enum';
import { Project } from '../../projects/entities/project.entity';
import { Application } from '../../applications/entities/application.entity';

@Entity('environments')
@Unique('uq_environments_project_name', ['projectId', 'name'])
@Index('idx_environments_project_id', ['projectId'])
export class Environment {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({
    type: 'enum',
    enum: EnvironmentType,
    default: EnvironmentType.DEVELOPMENT,
  })
  type: EnvironmentType;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;

  @ManyToOne(() => Project, (project) => project.environments, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'project_id', type: 'int' })
  projectId: number;

  @OneToMany(() => Application, (application) => application.environment)
  applications: Application[];
}
