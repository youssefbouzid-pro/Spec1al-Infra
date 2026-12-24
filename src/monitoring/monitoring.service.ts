import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { SchedulerRegistry } from '@nestjs/schedule';
import { Not, Repository } from 'typeorm';
import { Server } from '../servers/entities/server.entity';
import { Metric } from './entities/metric.entity';
import {
  ConnectionStatus,
  ServerStatus,
} from '../common/enums/server-status.enum';
import { AlertsService } from '../alerts/alerts.service';
import {
  MONITORING_PROVIDER,
  MetricSample,
  MonitoringProvider,
} from './interfaces/monitoring-provider.interface';
import {
  MetricHistoryQueryDto,
  MetricRangeQueryDto,
} from './dto/monitoring-query.dto';
import { paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

export interface ProcessSampleResult {
  metric: Metric;
  alertsCreated: number;
}

export type HistoryMetric = 'cpu' | 'ram' | 'availability';

const HISTORY_COLUMNS: Record<HistoryMetric, string> = {
  cpu: 'metric.cpuUsage',
  ram: 'metric.ramUsage',
  availability: 'metric.isUp',
};

@Injectable()
export class MonitoringService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(MonitoringService.name);
  private readonly intervalName = 'server-monitoring';
  private isRunning = false;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    @InjectRepository(Metric)
    private readonly metricsRepository: Repository<Metric>,
    private readonly alertsService: AlertsService,
    @Inject(MONITORING_PROVIDER)
    private readonly monitoringProvider: MonitoringProvider,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  onApplicationBootstrap(): void {
    const enabled =
      this.configService.get<string>('MONITORING_ENABLED', 'true') === 'true';
    if (!enabled) {
      this.logger.log('Periodic monitoring is disabled by configuration');
      return;
    }
    const intervalSeconds = Number(
      this.configService.get<string>('MONITORING_INTERVAL_SECONDS', '30'),
    );
    const interval = setInterval(() => {
      void this.runScheduledCollection();
    }, intervalSeconds * 1000);
    this.schedulerRegistry.addInterval(this.intervalName, interval);
    this.logger.log(
      `Periodic monitoring started: provider=${this.monitoringProvider.name}, interval=${intervalSeconds}s`,
    );
  }

  onApplicationShutdown(): void {
    if (this.schedulerRegistry.getIntervals().includes(this.intervalName)) {
      this.schedulerRegistry.deleteInterval(this.intervalName);
      this.logger.log('Periodic monitoring stopped');
    }
  }

  async runScheduledCollection(): Promise<void> {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    try {
      const servers = await this.serversRepository.find({
        where: { status: Not(ServerStatus.MAINTENANCE) },
      });
      for (const server of servers) {
        try {
          const sample = await this.monitoringProvider.collect(server);
          await this.processSample(server, sample);
        } catch (error) {
          this.logger.error(
            `Monitoring cycle failed for server #${server.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Monitoring cycle failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.isRunning = false;
    }
  }

  async processSample(
    server: Server,
    sample: MetricSample,
  ): Promise<ProcessSampleResult> {
    const timestamp = sample.timestamp ?? new Date();
    const metric = this.metricsRepository.create({
      serverId: server.id,
      cpuUsage: this.round(clamp(sample.cpuUsage, 0, 100)),
      ramUsage: this.round(clamp(sample.ramUsage, 0, 100)),
      isUp: sample.isUp,
      timestamp,
    });
    const saved = await this.metricsRepository.save(metric);

    const connectionStatus = sample.isUp
      ? ConnectionStatus.CONNECTED
      : ConnectionStatus.DISCONNECTED;
    const status = sample.isUp ? ServerStatus.ONLINE : ServerStatus.OFFLINE;
    await this.serversRepository.update(
      { id: server.id },
      { lastSeenAt: timestamp, connectionStatus, status },
    );
    server.lastSeenAt = timestamp;
    server.connectionStatus = connectionStatus;
    server.status = status;

    const createdAlerts = await this.alertsService.evaluateMetric(server, saved);
    return { metric: saved, alertsCreated: createdAlerts.length };
  }

  async collectNow(serverId: number): Promise<ProcessSampleResult> {
    const server = await this.requireServer(serverId);
    if (server.status === ServerStatus.MAINTENANCE) {
      throw new BadRequestException(
        'Monitoring is paused for servers in MAINTENANCE status',
      );
    }
    const sample = await this.monitoringProvider.collect(server);
    return this.processSample(server, sample);
  }

  async getLatest(serverId: number): Promise<Metric> {
    await this.requireServer(serverId);
    const metric = await this.metricsRepository.findOne({
      where: { serverId },
      order: { timestamp: 'DESC', id: 'DESC' },
    });
    if (!metric) {
      throw new NotFoundException(
        `No metrics recorded for server #${serverId} yet`,
      );
    }
    return metric;
  }

  async getMetrics(
    serverId: number,
    query: MetricRangeQueryDto,
  ): Promise<PaginatedResult<Metric>> {
    await this.requireServer(serverId);
    const qb = this.metricsRepository
      .createQueryBuilder('metric')
      .where('metric.serverId = :serverId', { serverId });
    this.applyDateRange(qb, query.from, query.to);
    qb.orderBy('metric.timestamp', 'DESC')
      .addOrderBy('metric.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [metrics, total] = await qb.getManyAndCount();
    return paginate(metrics, total, query.page, query.limit);
  }

  async getHistory(
    serverId: number,
    type: HistoryMetric,
    query: MetricHistoryQueryDto,
  ): Promise<Array<{ timestamp: Date; value: number | boolean }>> {
    await this.requireServer(serverId);
    const column = HISTORY_COLUMNS[type];
    const qb = this.metricsRepository
      .createQueryBuilder('metric')
      .select(['metric.timestamp', column])
      .where('metric.serverId = :serverId', { serverId });
    this.applyDateRange(qb, query.from, query.to);
    qb.orderBy('metric.timestamp', 'ASC')
      .addOrderBy('metric.id', 'ASC')
      .limit(query.limit);
    const rows = await qb.getMany();
    return rows.map((row) => ({
      timestamp: row.timestamp,
      value:
        type === 'cpu'
          ? row.cpuUsage
          : type === 'ram'
            ? row.ramUsage
            : row.isUp,
    }));
  }

  private applyDateRange(
    qb: ReturnType<Repository<Metric>['createQueryBuilder']>,
    from?: string,
    to?: string,
  ): void {
    if (from && to && new Date(from) > new Date(to)) {
      throw new BadRequestException('"from" must be earlier than "to"');
    }
    if (from) {
      qb.andWhere('metric.timestamp >= :from', { from: new Date(from) });
    }
    if (to) {
      qb.andWhere('metric.timestamp <= :to', { to: new Date(to) });
    }
  }

  private async requireServer(serverId: number): Promise<Server> {
    const server = await this.serversRepository.findOne({
      where: { id: serverId },
    });
    if (!server) {
      throw new NotFoundException(`Server #${serverId} not found`);
    }
    return server;
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
