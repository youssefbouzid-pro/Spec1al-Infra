import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application } from './entities/application.entity';
import { ServersService } from '../servers/servers.service';
import { EnvironmentsService } from '../environments/environments.service';
import {
  CreateApplicationDto,
  UpdateApplicationDto,
} from './dto/application.dto';
import { FindApplicationsQueryDto } from './dto/find-applications-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'application.id',
  name: 'application.name',
  version: 'application.version',
  status: 'application.status',
  createdAt: 'application.createdAt',
  updatedAt: 'application.updatedAt',
};

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    private readonly serversService: ServersService,
    private readonly environmentsService: EnvironmentsService,
  ) {}

  async create(dto: CreateApplicationDto): Promise<Application> {
    const server = await this.serversService.findById(dto.serverId);
    if (dto.environmentId) {
      const environment = await this.environmentsService.findById(
        dto.environmentId,
      );
      if (environment.projectId !== server.projectId) {
        throw new BadRequestException(
          "The environment does not belong to the server's project",
        );
      }
    }
    const entity = this.applicationsRepository.create({
      name: dto.name.trim(),
      version: dto.version.trim(),
      serverId: dto.serverId,
      environmentId: dto.environmentId ?? null,
    });
    if (dto.status !== undefined) {
      entity.status = dto.status;
    }
    const saved = await this.applicationsRepository.save(entity);
    return this.findById(saved.id);
  }

  async findAll(
    query: FindApplicationsQueryDto,
  ): Promise<PaginatedResult<Application>> {
    const qb = this.applicationsRepository
      .createQueryBuilder('application')
      .leftJoinAndSelect('application.server', 'server')
      .leftJoinAndSelect('application.environment', 'environment');
    if (query.serverId) {
      qb.andWhere('application.serverId = :serverId', {
        serverId: query.serverId,
      });
    }
    if (query.environmentId) {
      qb.andWhere('application.environmentId = :environmentId', {
        environmentId: query.environmentId,
      });
    }
    if (query.status) {
      qb.andWhere('application.status = :status', { status: query.status });
    }
    if (query.search) {
      const search = `%${escapeLike(query.search.trim().toLowerCase())}%`;
      qb.andWhere('(LOWER(application.name) LIKE :search OR LOWER(application.version) LIKE :search)', {
        search,
      });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [applications, total] = await qb.getManyAndCount();
    return paginate(applications, total, query.page, query.limit);
  }

  async findById(id: number): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
      relations: ['server', 'environment'],
    });
    if (!application) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    return application;
  }

  async update(id: number, dto: UpdateApplicationDto): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
    });
    if (!application) {
      throw new NotFoundException(`Application #${id} not found`);
    }

    const effectiveServerId = dto.serverId ?? application.serverId;
    const effectiveEnvironmentId =
      dto.environmentId !== undefined
        ? dto.environmentId
        : application.environmentId;

    if (
      dto.serverId !== undefined ||
      dto.environmentId !== undefined
    ) {
      const server = await this.serversService.findById(effectiveServerId);
      if (effectiveEnvironmentId) {
        const environment = await this.environmentsService.findById(
          effectiveEnvironmentId,
        );
        if (environment.projectId !== server.projectId) {
          throw new BadRequestException(
            "The environment does not belong to the server's project",
          );
        }
      }
      application.serverId = effectiveServerId;
      application.environmentId = effectiveEnvironmentId ?? null;
    }

    if (dto.name !== undefined) application.name = dto.name.trim();
    if (dto.version !== undefined) application.version = dto.version.trim();
    if (dto.status !== undefined) application.status = dto.status;
    await this.applicationsRepository.save(application);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
    });
    if (!application) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    await this.applicationsRepository.remove(application);
  }
}
