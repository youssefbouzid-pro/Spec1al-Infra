import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './entities/team.entity';
import { Project } from '../projects/entities/project.entity';
import { UsersService } from '../users/users.service';
import { CreateTeamDto, UpdateTeamDto } from './dto/team.dto';
import { FindTeamsQueryDto } from './dto/find-teams-query.dto';
import { escapeLike, paginate } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'team.id',
  name: 'team.name',
  createdAt: 'team.createdAt',
  updatedAt: 'team.updatedAt',
};

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teamsRepository: Repository<Team>,
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreateTeamDto): Promise<Team> {
    const name = dto.name.trim();
    const duplicate = await this.teamsRepository.findOne({ where: { name } });
    if (duplicate) {
      throw new ConflictException(`Team name "${name}" is already in use`);
    }
    const team = this.teamsRepository.create({
      name,
      description: dto.description?.trim() ?? null,
    });
    const saved = await this.teamsRepository.save(team);
    if (dto.memberIds && dto.memberIds.length > 0) {
      const members = await this.usersService.ensureUsersExist(dto.memberIds);
      saved.members = members;
      await this.teamsRepository.save(saved);
    }
    return this.findById(saved.id);
  }

  async findAll(query: FindTeamsQueryDto): Promise<PaginatedResult<Team>> {
    const qb = this.teamsRepository.createQueryBuilder('team');
    if (query.search) {
      qb.andWhere('LOWER(team.name) LIKE :search', {
        search: `%${escapeLike(query.search.trim().toLowerCase())}%`,
      });
    }
    if (query.memberId) {
      qb.innerJoin('team.members', 'member', 'member.id = :memberId', {
        memberId: query.memberId,
      });
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder)
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const [teams, total] = await qb.getManyAndCount();
    return paginate(teams, total, query.page, query.limit);
  }

  async findById(id: number): Promise<Team> {
    const team = await this.teamsRepository.findOne({
      where: { id },
      relations: ['members', 'projects'],
    });
    if (!team) {
      throw new NotFoundException(`Team #${id} not found`);
    }
    return team;
  }

  async update(id: number, dto: UpdateTeamDto): Promise<Team> {
    const team = await this.findById(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== team.name) {
        const duplicate = await this.teamsRepository.findOne({ where: { name } });
        if (duplicate) {
          throw new ConflictException(`Team name "${name}" is already in use`);
        }
        team.name = name;
      }
    }
    if (dto.description !== undefined) {
      team.description = dto.description?.trim() ?? null;
    }
    await this.teamsRepository.save(team);
    return this.findById(id);
  }

  async remove(id: number): Promise<void> {
    const team = await this.teamsRepository.findOne({ where: { id } });
    if (!team) {
      throw new NotFoundException(`Team #${id} not found`);
    }
    const projectCount = await this.projectsRepository.count({
      where: { teamId: id },
    });
    if (projectCount > 0) {
      throw new ConflictException(
        'Cannot delete a team that still owns projects. Reassign or delete its projects first.',
      );
    }
    await this.teamsRepository.remove(team);
  }

  async addMember(teamId: number, userId: number): Promise<Team> {
    const team = await this.findById(teamId);
    const [user] = await this.usersService.ensureUsersExist([userId]);
    if (team.members.some((member) => member.id === userId)) {
      throw new ConflictException('User is already a member of this team');
    }
    team.members.push(user);
    await this.teamsRepository.save(team);
    return this.findById(teamId);
  }

  async removeMember(teamId: number, userId: number): Promise<Team> {
    const team = await this.findById(teamId);
    if (!team.members.some((member) => member.id === userId)) {
      throw new NotFoundException('User is not a member of this team');
    }
    team.members = team.members.filter((member) => member.id !== userId);
    await this.teamsRepository.save(team);
    return this.findById(teamId);
  }
}
