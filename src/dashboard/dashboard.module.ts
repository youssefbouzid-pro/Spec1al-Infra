import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Team } from '../teams/entities/team.entity';
import { Project } from '../projects/entities/project.entity';
import { Server } from '../servers/entities/server.entity';
import { Application } from '../applications/entities/application.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Team,
      Project,
      Server,
      Application,
      Alert,
      Metric,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
