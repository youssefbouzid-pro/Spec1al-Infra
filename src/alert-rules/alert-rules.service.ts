import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertRule } from './entities/alert-rule.entity';
import { ServersService } from '../servers/servers.service';
import {
  CreateAlertRuleDto,
  UpdateAlertRuleDto,
} from './dto/alert-rule.dto';
import { FindAlertRulesQueryDto } from './dto/find-alert-rules-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'rule.id',
  metricType: 'rule.metricType',
  threshold: 'rule.threshold',
  severity: 'rule.severity',
  enabled: 'rule.enabled',
  createdAt: 'rule.createdAt',
  updatedAt: 'rule.updatedAt',
};

@Injectable()
export class AlertRulesService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly alertRulesRepository: Repository<AlertRule>,
    private readonly serversService: ServersService,
  ) {}

  async create(dto: CreateAlertRuleDto): Promise<AlertRule> {
    await this.serversService.findById(dto.serverId);
    const duplicate = await this.alertRulesRepository.findOne({
      where: {
        serverId: dto.serverId,
        metricType: dto.metricType,
        threshold: dto.threshold,
        severity: dto.severity,
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'An identical alert rule already exists for this server',
      );
    }
    const entity = this.alertRulesRepository.create({
      metricType: dto.metricType,
      threshold: dto.threshold,
      severity: dto.severity,
      enabled: dto.enabled,
      serverId: dto.serverId,
    });
    const saved = await this.alertRulesRepository.save(entity);
    return this.findById(saved.id);
  }

  async findAll(
    query: FindAlertRulesQueryDto,
  ): Promise<PaginatedResult<AlertRule>> {
    const qb = this.alertRulesRepository
      .createQueryBuilder('rule')
      .leftJoinAndSelect('rule.server', 'server');
    if (query.serverId) {
      qb.andWhere('rule.serverId = :serverId', { serverId: query.serverId });
    }
    if (query.metricType) {
      qb.andWhere('rule.metricType = :metricType', {
        metricType: query.metricType,
      });
    }
    if (query.severity) {
      qb.andWhere('rule.severity = :severity', { severity: query.severity });
    }
    if (query.enabled !== undefined) {
      qb.andWhere('rule.enabled = :enabled', { enabled: query.enabled });
    }
    if (query.search) {
      qb.andWhere('LOWER(server.name) LIKE :search', {
        search: `%${escapeLike(query.search.trim().toLowerCase())}%`,
      });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [rules, total] = await qb.getManyAndCount();
    return paginate(rules, total, query.page, query.limit);
  }

  async findById(id: number): Promise<AlertRule> {
    const rule = await this.alertRulesRepository.findOne({
      where: { id },
      relations: ['server'],
    });
    if (!rule) {
      throw new NotFoundException(`Alert rule #${id} not found`);
    }
    return rule;
  }

  async update(id: number, dto: UpdateAlertRuleDto): Promise<AlertRule> {
    const rule = await this.alertRulesRepository.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`Alert rule #${id} not found`);
    }
    if (dto.serverId !== undefined && dto.serverId !== rule.serverId) {
      await this.serversService.findById(dto.serverId);
      rule.serverId = dto.serverId;
    }
    if (dto.metricType !== undefined) rule.metricType = dto.metricType;
    if (dto.threshold !== undefined) rule.threshold = dto.threshold;
    if (dto.severity !== undefined) rule.severity = dto.severity;
    if (dto.enabled !== undefined) rule.enabled = dto.enabled;

    const duplicate = await this.alertRulesRepository.findOne({
      where: {
        serverId: rule.serverId,
        metricType: rule.metricType,
        threshold: rule.threshold,
        severity: rule.severity,
      },
    });
    if (duplicate && duplicate.id !== id) {
      throw new ConflictException(
        'An identical alert rule already exists for this server',
      );
    }
    await this.alertRulesRepository.save(rule);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const rule = await this.alertRulesRepository.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`Alert rule #${id} not found`);
    }
    await this.alertRulesRepository.remove(rule);
  }
}
