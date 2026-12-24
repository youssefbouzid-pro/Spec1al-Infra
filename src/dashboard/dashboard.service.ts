import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from '../teams/entities/team.entity';
import { Project } from '../projects/entities/project.entity';
import { Server } from '../servers/entities/server.entity';
import { Application } from '../applications/entities/application.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import {
  AlertSeverity,
  AlertStatus,
} from '../common/enums/alert.enum';
import { ServerStatus } from '../common/enums/server-status.enum';
import { DashboardTrendsQueryDto } from './dto/dashboard-trends-query.dto';

export interface TrendPoint {
  timestamp: string;
  avgCpuUsage: number;
  avgRamUsage: number;
  samples: number;
  uptimePercent: number;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Team)
    private readonly teamsRepository: Repository<Team>,
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    @InjectRepository(Alert)
    private readonly alertsRepository: Repository<Alert>,
    @InjectRepository(Metric)
    private readonly metricsRepository: Repository<Metric>,
  ) {}

  async getSummary() {
    const [
      totalTeams,
      totalProjects,
      totalServers,
      onlineServers,
      offlineServers,
      totalApplications,
      activeAlerts,
      criticalAlerts,
      averages,
      recentIncidents,
      monitoringTrends,
    ] = await Promise.all([
      this.teamsRepository.count(),
      this.projectsRepository.count(),
      this.serversRepository.count(),
      this.serversRepository.count({ where: { status: ServerStatus.ONLINE } }),
      this.serversRepository.count({ where: { status: ServerStatus.OFFLINE } }),
      this.applicationsRepository.count(),
      this.alertsRepository.count({ where: { status: AlertStatus.ACTIVE } }),
      this.alertsRepository.count({
        where: { status: AlertStatus.ACTIVE, severity: AlertSeverity.CRITICAL },
      }),
      this.getAverageUsage(),
      this.alertsRepository
        .createQueryBuilder('alert')
        .leftJoinAndSelect('alert.alertRule', 'alertRule')
        .leftJoinAndSelect('alertRule.server', 'server')
        .orderBy('alert.createdAt', 'DESC')
        .take(10)
        .getMany(),
      this.getTrends({ hours: 24, bucketMinutes: 60 }),
    ]);

    return {
      totals: {
        teams: totalTeams,
        projects: totalProjects,
        servers: totalServers,
        applications: totalApplications,
      },
      servers: {
        online: onlineServers,
        offline: offlineServers,
        other: totalServers - onlineServers - offlineServers,
      },
      alerts: {
        active: activeAlerts,
        critical: criticalAlerts,
      },
      metrics: {
        averageCpuUsage: averages.avgCpuUsage,
        averageRamUsage: averages.avgRamUsage,
      },
      recentIncidents,
      monitoringTrends,
    };
  }

  async getTrends(dto: DashboardTrendsQueryDto): Promise<{
    hours: number;
    bucketMinutes: number;
    from: string;
    points: TrendPoint[];
  }> {
    const { hours, bucketMinutes } = dto;
    const bucketSeconds = bucketMinutes * 60;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const rows: Array<{
      bucket: Date | string;
      avgCpuUsage: string | number | null;
      avgRamUsage: string | number | null;
      samples: string | number;
      upSamples: string | number | null;
    }> = await this.metricsRepository.query(
      `SELECT
         FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(timestamp) / ?) * ?) AS bucket,
         AVG(cpu_usage) AS avgCpuUsage,
         AVG(ram_usage) AS avgRamUsage,
         COUNT(*) AS samples,
         SUM(CASE WHEN is_up = 1 THEN 1 ELSE 0 END) AS upSamples
       FROM metrics
       WHERE timestamp >= ?
       GROUP BY bucket
       ORDER BY bucket ASC`,
      [bucketSeconds, bucketSeconds, since],
    );

    const points: TrendPoint[] = rows.map((row) => {
      const samples = Number(row.samples);
      const upSamples = Number(row.upSamples ?? 0);
      const bucketDate =
        row.bucket instanceof Date ? row.bucket : new Date(row.bucket);
      return {
        timestamp: bucketDate.toISOString(),
        avgCpuUsage: this.round(Number(row.avgCpuUsage ?? 0)),
        avgRamUsage: this.round(Number(row.avgRamUsage ?? 0)),
        samples,
        uptimePercent:
          samples === 0 ? 0 : this.round((upSamples / samples) * 100),
      };
    });

    return {
      hours,
      bucketMinutes,
      from: since.toISOString(),
      points,
    };
  }

  private async getAverageUsage(): Promise<{
    avgCpuUsage: number;
    avgRamUsage: number;
  }> {
    const rows: Array<{
      avgCpuUsage: string | number | null;
      avgRamUsage: string | number | null;
    }> = await this.metricsRepository.query(
      `SELECT AVG(m.cpu_usage) AS avgCpuUsage, AVG(m.ram_usage) AS avgRamUsage
       FROM metrics m
       INNER JOIN (
         SELECT server_id, MAX(id) AS latest_id
         FROM metrics
         GROUP BY server_id
       ) latest ON latest.latest_id = m.id`,
    );
    const row = rows[0];
    return {
      avgCpuUsage: this.round(Number(row?.avgCpuUsage ?? 0)),
      avgRamUsage: this.round(Number(row?.avgRamUsage ?? 0)),
    };
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
