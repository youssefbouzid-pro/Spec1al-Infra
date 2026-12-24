import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Alert } from './entities/alert.entity';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import { Server } from '../servers/entities/server.entity';
import { FindAlertsQueryDto } from './dto/find-alerts-query.dto';
import { paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import {
  AlertStatus,
  MetricType,
} from '../common/enums/alert.enum';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'alert.id',
  createdAt: 'alert.createdAt',
  severity: 'alert.severity',
  status: 'alert.status',
  acknowledgedAt: 'alert.acknowledgedAt',
  resolvedAt: 'alert.resolvedAt',
};

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertsRepository: Repository<Alert>,
    @InjectRepository(AlertRule)
    private readonly alertRulesRepository: Repository<AlertRule>,
  ) {}

  async evaluateMetric(server: Server, metric: Metric): Promise<Alert[]> {
    const rules = await this.alertRulesRepository.find({
      where: { serverId: server.id, enabled: true },
    });
    const createdAlerts: Alert[] = [];

    for (const rule of rules) {
      if (!this.isViolated(rule, metric)) {
        continue;
      }
      const existing = await this.alertsRepository.findOne({
        where: {
          alertRuleId: rule.id,
          status: In([AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED]),
        },
      });
      if (existing) {
        continue;
      }
      const alert = this.alertsRepository.create({
        message: this.buildMessage(server, metric, rule),
        severity: rule.severity,
        status: AlertStatus.ACTIVE,
        alertRuleId: rule.id,
      });
      createdAlerts.push(await this.alertsRepository.save(alert));
    }
    return createdAlerts;
  }

  private isViolated(rule: AlertRule, metric: Metric): boolean {
    switch (rule.metricType) {
      case MetricType.CPU:
        return metric.cpuUsage > rule.threshold;
      case MetricType.RAM:
        return metric.ramUsage > rule.threshold;
      case MetricType.AVAILABILITY:
        return !metric.isUp;
      default:
        return false;
    }
  }

  private buildMessage(server: Server, metric: Metric, rule: AlertRule): string {
    let message: string;
    switch (rule.metricType) {
      case MetricType.CPU:
        message = `CPU usage on server "${server.name}" reached ${metric.cpuUsage.toFixed(2)}% (threshold ${rule.threshold}%)`;
        break;
      case MetricType.RAM:
        message = `RAM usage on server "${server.name}" reached ${metric.ramUsage.toFixed(2)}% (threshold ${rule.threshold}%)`;
        break;
      case MetricType.AVAILABILITY:
        message = `Server "${server.name}" is unavailable`;
        break;
      default:
        message = `Alert rule #${rule.id} triggered on server "${server.name}"`;
    }
    return message.slice(0, 500);
  }

  async findAll(query: FindAlertsQueryDto): Promise<PaginatedResult<Alert>> {
    const qb = this.alertsRepository
      .createQueryBuilder('alert')
      .innerJoinAndSelect('alert.alertRule', 'alertRule')
      .leftJoinAndSelect('alertRule.server', 'server');
    if (query.status) {
      qb.andWhere('alert.status = :status', { status: query.status });
    }
    if (query.severity) {
      qb.andWhere('alert.severity = :severity', { severity: query.severity });
    }
    if (query.serverId) {
      qb.andWhere('alertRule.serverId = :serverId', {
        serverId: query.serverId,
      });
    }
    if (query.alertRuleId) {
      qb.andWhere('alert.alertRuleId = :alertRuleId', {
        alertRuleId: query.alertRuleId,
      });
    }
    if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
      throw new BadRequestException('"from" must be earlier than "to"');
    }
    if (query.from) {
      qb.andWhere('alert.createdAt >= :from', { from: new Date(query.from) });
    }
    if (query.to) {
      qb.andWhere('alert.createdAt <= :to', { to: new Date(query.to) });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [alerts, total] = await qb.getManyAndCount();
    return paginate(alerts, total, query.page, query.limit);
  }

  async findHistory(query: FindAlertsQueryDto): Promise<PaginatedResult<Alert>> {
    return this.findAll({
      ...query,
      status: query.status ?? AlertStatus.RESOLVED,
    });
  }

  async findById(id: number): Promise<Alert> {
    const alert = await this.alertsRepository.findOne({
      where: { id },
      relations: ['alertRule', 'alertRule.server'],
    });
    if (!alert) {
      throw new NotFoundException(`Alert #${id} not found`);
    }
    return alert;
  }

  async acknowledge(id: number): Promise<Alert> {
    const alert = await this.alertsRepository.findOne({ where: { id } });
    if (!alert) {
      throw new NotFoundException(`Alert #${id} not found`);
    }
    if (alert.status !== AlertStatus.ACTIVE) {
      throw new ConflictException(
        `Only ACTIVE alerts can be acknowledged (current status: ${alert.status})`,
      );
    }
    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedAt = new Date();
    await this.alertsRepository.save(alert);
    return this.findById(id);
  }

  async resolve(id: number): Promise<Alert> {
    const alert = await this.alertsRepository.findOne({ where: { id } });
    if (!alert) {
      throw new NotFoundException(`Alert #${id} not found`);
    }
    if (alert.status === AlertStatus.RESOLVED) {
      throw new ConflictException('Alert is already resolved');
    }
    alert.status = AlertStatus.RESOLVED;
    alert.resolvedAt = new Date();
    await this.alertsRepository.save(alert);
    return this.findById(id);
  }
}
