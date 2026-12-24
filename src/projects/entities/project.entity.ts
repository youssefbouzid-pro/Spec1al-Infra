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
import { Team } from '../../teams/entities/team.entity';
import { Environment } from '../../environments/entities/environment.entity';
import { Server } from '../../servers/entities/server.entity';

@Entity('projects')
@Index('idx_projects_team_id', ['teamId'])
export class Project {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;

  @ManyToOne(() => Team, (team) => team.projects, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @OneToMany(() => Environment, (environment) => environment.project)
  environments: Environment[];

  @OneToMany(() => Server, (server) => server.project)
  servers: Server[];
}
