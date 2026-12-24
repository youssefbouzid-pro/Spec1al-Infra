import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Server } from '../servers/entities/server.entity';
import { Metric } from './entities/metric.entity';
import { AlertsModule } from '../alerts/alerts.module';
import { MonitoringService } from './monitoring.service';
import { MonitoringController } from './monitoring.controller';
import {
  MONITORING_PROVIDER,
  MonitoringProvider,
} from './interfaces/monitoring-provider.interface';
import { SimulatedMonitoringProvider } from './providers/simulated-monitoring.provider';
import { AgentMonitoringProvider } from './providers/agent-monitoring.provider';

@Module({
  imports: [TypeOrmModule.forFeature([Server, Metric]), AlertsModule],
  controllers: [MonitoringController],
  providers: [
    SimulatedMonitoringProvider,
    AgentMonitoringProvider,
    {
      provide: MONITORING_PROVIDER,
      inject: [
        ConfigService,
        SimulatedMonitoringProvider,
        AgentMonitoringProvider,
      ],
      useFactory: (
        configService: ConfigService,
        simulated: SimulatedMonitoringProvider,
        agent: AgentMonitoringProvider,
      ): MonitoringProvider =>
        configService.get<string>('MONITORING_PROVIDER', 'simulated') === 'agent'
          ? agent
          : simulated,
    },
    MonitoringService,
  ],
  exports: [MonitoringService, MONITORING_PROVIDER],
})
export class MonitoringModule {}
