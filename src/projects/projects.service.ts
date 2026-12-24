import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { Environment } from '../environments/entities/environment.entity';
import { Server } from '../servers/entities/server.entity';
import { TeamsService } from '../teams/teams.service';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { FindProjectsQueryDto } from './dto/find-projects-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'project.id',
  name: 'project.name',
  createdAt: 'project.createdAt',
  updatedAt: 'project.updatedAt',
};

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    @InjectRepository(Environment)
    private readonly environmentsRepository: Repository<Environment>,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    private readonly teamsService: TeamsService,
  ) {}

  async create(dto: CreateProjectDto): Promise<Project> {
    await this.teamsService.findById(dto.teamId);
    const entity = this.projectsRepository.create({
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      teamId: dto.teamId,
    });
    const saved = await this.projectsRepository.save(entity);
    return this.findById(saved.id);
  }

  async findAll(query: FindProjectsQueryDto): Promise<PaginatedResult<Project>> {
    const qb = this.projectsRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.team', 'team');
    if (query.teamId) {
      qb.andWhere('project.teamId = :teamId', { teamId: query.teamId });
    }
    if (query.search) {
      qb.andWhere('LOWER(project.name) LIKE :search', {
        search: `%${escapeLike(query.search.trim().toLowerCase())}%`,
      });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [projects, total] = await qb.getManyAndCount();
    return paginate(projects, total, query.page, query.limit);
  }

  async findById(id: number): Promise<Project> {
    const project = await this.projectsRepository.findOne({
      where: { id },
      relations: ['team', 'environments'],
    });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }
    return project;
  }

  async update(id: number, dto: UpdateProjectDto): Promise<Project> {
    const project = await this.projectsRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }
    if (dto.teamId !== undefined && dto.teamId !== project.teamId) {
      await this.teamsService.findById(dto.teamId);
      project.teamId = dto.teamId;
    }
    if (dto.name !== undefined) {
      project.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      project.description = dto.description?.trim() ?? null;
    }
    await this.projectsRepository.save(project);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const project = await this.projectsRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }
    const serverCount = await this.serversRepository.count({
      where: { projectId: id },
    });
    if (serverCount > 0) {
      throw new ConflictException(
        'Cannot delete a project that still has servers. Delete or move its servers first.',
      );
    }
    await this.environmentsRepository.delete({ projectId: id });
    await this.projectsRepository.remove(project);
  }
}
