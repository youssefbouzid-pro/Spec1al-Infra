import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Server } from './entities/server.entity';
import { Application } from '../applications/entities/application.entity';
import { ProjectsService } from '../projects/projects.service';
import { CreateServerDto, UpdateServerDto } from './dto/server.dto';
import { FindServersQueryDto } from './dto/find-servers-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { ServerStatus } from '../common/enums/server-status.enum';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'server.id',
  name: 'server.name',
  cpu: 'server.cpu',
  ram: 'server.ram',
  storage: 'server.storage',
  status: 'server.status',
  createdAt: 'server.createdAt',
  updatedAt: 'server.updatedAt',
};

@Injectable()
export class ServersService {
  constructor(
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create(dto: CreateServerDto): Promise<Server> {
    await this.projectsService.findById(dto.projectId);
    const name = dto.name.trim();
    const duplicate = await this.serversRepository.findOne({
      where: { name, projectId: dto.projectId },
    });
    if (duplicate) {
      throw new ConflictException(
        `A server named "${name}" already exists in this project`,
      );
    }
    const entity = this.serversRepository.create({
      name,
      provider: dto.provider.trim(),
      region: dto.region.trim(),
      cpu: dto.cpu,
      ram: dto.ram,
      storage: dto.storage,
      ip: dto.ip,
      hostname: dto.hostname?.trim() ?? null,
      publicIp: dto.publicIp ?? null,
      privateIp: dto.privateIp ?? null,
      sshPort: dto.sshPort ?? 22,
      projectId: dto.projectId,
      status: dto.status ?? ServerStatus.UNKNOWN,
      agentIdentifier: randomUUID(),
    });
    const saved = await this.serversRepository.save(entity);
    return this.findById(saved.id);
  }

  async findAll(query: FindServersQueryDto): Promise<PaginatedResult<Server>> {
    const qb = this.serversRepository
      .createQueryBuilder('server')
      .leftJoinAndSelect('server.project', 'project');
    if (query.projectId) {
      qb.andWhere('server.projectId = :projectId', {
        projectId: query.projectId,
      });
    }
    if (query.status) {
      qb.andWhere('server.status = :status', { status: query.status });
    }
    if (query.provider) {
      qb.andWhere('LOWER(server.provider) = :provider', {
        provider: query.provider.trim().toLowerCase(),
      });
    }
    if (query.search) {
      const search = `%${escapeLike(query.search.trim().toLowerCase())}%`;
      qb.andWhere(
        '(LOWER(server.name) LIKE :search OR LOWER(server.ip) LIKE :search OR LOWER(server.region) LIKE :search)',
        { search },
      );
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [servers, total] = await qb.getManyAndCount();
    return paginate(servers, total, query.page, query.limit);
  }

  async findById(id: number): Promise<Server> {
    const server = await this.serversRepository.findOne({
      where: { id },
      relations: ['project'],
    });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }
    return server;
  }

  async update(id: number, dto: UpdateServerDto): Promise<Server> {
    const server = await this.serversRepository.findOne({ where: { id } });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }
    if (dto.projectId !== undefined && dto.projectId !== server.projectId) {
      await this.projectsService.findById(dto.projectId);
      server.projectId = dto.projectId;
    }
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== server.name) {
        const duplicate = await this.serversRepository.findOne({
          where: { name, projectId: server.projectId },
        });
        if (duplicate && duplicate.id !== id) {
          throw new ConflictException(
            `A server named "${name}" already exists in this project`,
          );
        }
        server.name = name;
      }
    }
    if (dto.provider !== undefined) server.provider = dto.provider.trim();
    if (dto.region !== undefined) server.region = dto.region.trim();
    if (dto.cpu !== undefined) server.cpu = dto.cpu;
    if (dto.ram !== undefined) server.ram = dto.ram;
    if (dto.storage !== undefined) server.storage = dto.storage;
    if (dto.ip !== undefined) server.ip = dto.ip;
    if (dto.hostname !== undefined) server.hostname = dto.hostname.trim();
    if (dto.publicIp !== undefined) server.publicIp = dto.publicIp;
    if (dto.privateIp !== undefined) server.privateIp = dto.privateIp;
    if (dto.sshPort !== undefined) server.sshPort = dto.sshPort;
    if (dto.status !== undefined) server.status = dto.status;
    await this.serversRepository.save(server);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const server = await this.serversRepository.findOne({ where: { id } });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }
    const applicationCount = await this.applicationsRepository.count({
      where: { serverId: id },
    });
    if (applicationCount > 0) {
      throw new ConflictException(
        'Cannot delete a server that still hosts applications. Delete or move its applications first.',
      );
    }
    await this.serversRepository.remove(server);
  }
}
