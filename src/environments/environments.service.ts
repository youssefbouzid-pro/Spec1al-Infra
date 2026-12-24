import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Environment } from './entities/environment.entity';
import { ProjectsService } from '../projects/projects.service';
import {
  CreateEnvironmentDto,
  UpdateEnvironmentDto,
} from './dto/environment.dto';
import { FindEnvironmentsQueryDto } from './dto/find-environments-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'environment.id',
  name: 'environment.name',
  type: 'environment.type',
  createdAt: 'environment.createdAt',
  updatedAt: 'environment.updatedAt',
};

@Injectable()
export class EnvironmentsService {
  constructor(
    @InjectRepository(Environment)
    private readonly environmentsRepository: Repository<Environment>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create(dto: CreateEnvironmentDto): Promise<Environment> {
    await this.projectsService.findById(dto.projectId);
    const name = dto.name.trim();
    const duplicate = await this.environmentsRepository.findOne({
      where: { projectId: dto.projectId, name },
    });
    if (duplicate) {
      throw new ConflictException(
        `Environment "${name}" already exists in this project`,
      );
    }
    const entity = this.environmentsRepository.create({
      name,
      type: dto.type,
      projectId: dto.projectId,
    });
    const saved = await this.environmentsRepository.save(entity);
    return this.findById(saved.id);
  }

  async findAll(
    query: FindEnvironmentsQueryDto,
  ): Promise<PaginatedResult<Environment>> {
    const qb = this.environmentsRepository
      .createQueryBuilder('environment')
      .leftJoinAndSelect('environment.project', 'project');
    if (query.projectId) {
      qb.andWhere('environment.projectId = :projectId', {
        projectId: query.projectId,
      });
    }
    if (query.type) {
      qb.andWhere('environment.type = :type', { type: query.type });
    }
    if (query.search) {
      qb.andWhere('LOWER(environment.name) LIKE :search', {
        search: `%${escapeLike(query.search.trim().toLowerCase())}%`,
      });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [environments, total] = await qb.getManyAndCount();
    return paginate(environments, total, query.page, query.limit);
  }

  async findById(id: number): Promise<Environment> {
    const environment = await this.environmentsRepository.findOne({
      where: { id },
      relations: ['project'],
    });
    if (!environment) {
      throw new NotFoundException(`Environment #${id} not found`);
    }
    return environment;
  }

  async update(id: number, dto: UpdateEnvironmentDto): Promise<Environment> {
    const environment = await this.environmentsRepository.findOne({
      where: { id },
    });
    if (!environment) {
      throw new NotFoundException(`Environment #${id} not found`);
    }
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== environment.name) {
        const duplicate = await this.environmentsRepository.findOne({
          where: { projectId: environment.projectId, name },
        });
        if (duplicate) {
          throw new ConflictException(
            `Environment "${name}" already exists in this project`,
          );
        }
        environment.name = name;
      }
    }
    if (dto.type !== undefined) {
      environment.type = dto.type;
    }
    await this.environmentsRepository.save(environment);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const environment = await this.environmentsRepository.findOne({
      where: { id },
    });
    if (!environment) {
      throw new NotFoundException(`Environment #${id} not found`);
    }
    await this.environmentsRepository.remove(environment);
  }
}
