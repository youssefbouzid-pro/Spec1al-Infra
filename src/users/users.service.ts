import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { FindUsersQueryDto } from './dto/find-users-query.dto';
import { paginate, escapeLike } from '../common/utils/pagination.util';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { UserRole } from '../common/enums/user-role.enum';

export type SafeUser = Omit<User, 'password'>;

const SORTABLE_FIELDS: Record<string, string> = {
  id: 'user.id',
  email: 'user.email',
  fullName: 'user.fullName',
  role: 'user.role',
  createdAt: 'user.createdAt',
  updatedAt: 'user.updatedAt',
};

@Injectable()
export class UsersService {
  private readonly saltRounds: number;

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {
    this.saltRounds = Number(
      this.configService.get<string>('BCRYPT_SALT_ROUNDS', '12'),
    );
  }

  async count(): Promise<number> {
    return this.usersRepository.count();
  }

  async countAdmins(): Promise<number> {
    return this.usersRepository.count({ where: { role: UserRole.ADMIN } });
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async findById(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }
    return user;
  }

  async findByIdWithPassword(id: number): Promise<User> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }
    return user;
  }

  async ensureUsersExist(ids: number[]): Promise<User[]> {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) {
      return [];
    }
    const users = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.id IN (:...ids)', { ids: uniqueIds })
      .getMany();
    if (users.length !== uniqueIds.length) {
      const found = new Set(users.map((user) => user.id));
      const missing = uniqueIds.filter((id) => !found.has(id));
      throw new NotFoundException(
        `User(s) not found: ${missing.join(', ')}`,
      );
    }
    return users;
  }

  async create(dto: CreateUserDto): Promise<SafeUser> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const passwordHash = await this.hashPassword(dto.password);
    const entity = this.usersRepository.create({
      email,
      password: passwordHash,
      fullName: dto.fullName.trim(),
      role: dto.role,
    });
    const saved = await this.usersRepository.save(entity);
    return this.sanitize(saved);
  }

  async createInitialAdmin(dto: CreateUserDto): Promise<SafeUser> {
    if ((await this.count()) > 0) {
      throw new ConflictException(
        'Initial administrator already exists. Sign in and use the users API to create more accounts.',
      );
    }
    return this.create({ ...dto, role: UserRole.ADMIN });
  }

  async findAll(
    query: FindUsersQueryDto,
  ): Promise<PaginatedResult<SafeUser>> {
    const qb = this.usersRepository.createQueryBuilder('user');
    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }
    if (query.search) {
      const search = `%${escapeLike(query.search.trim().toLowerCase())}%`;
      qb.andWhere(
        '(LOWER(user.email) LIKE :search OR LOWER(user.fullName) LIKE :search)',
        { search },
      );
    }
    const sortColumn = SORTABLE_FIELDS[query.sortBy] ?? SORTABLE_FIELDS.createdAt;
    qb.orderBy(sortColumn, query.sortOrder).skip((query.page - 1) * query.limit).take(query.limit);
    const [users, total] = await qb.getManyAndCount();
    return paginate(users, total, query.page, query.limit);
  }

  async update(id: number, dto: UpdateUserDto): Promise<SafeUser> {
    const user = await this.findById(id);
    if (dto.email && dto.email.trim().toLowerCase() !== user.email) {
      const email = dto.email.trim().toLowerCase();
      const existing = await this.findByEmail(email);
      if (existing && existing.id !== id) {
        throw new ConflictException('Email is already registered');
      }
      user.email = email;
    }
    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName.trim();
    }
    if (dto.role !== undefined && dto.role !== user.role) {
      if (user.role === UserRole.ADMIN) {
        const admins = await this.countAdmins();
        if (admins <= 1) {
          throw new BadRequestException(
            'Cannot change the role of the last administrator',
          );
        }
      }
      user.role = dto.role;
    }
    const saved = await this.usersRepository.save(user);
    return this.sanitize(saved);
  }

  async updateProfile(
    id: number,
    data: { email?: string; fullName?: string },
  ): Promise<SafeUser> {
    return this.update(id, data);
  }

  async setPassword(id: number, newPassword: string): Promise<void> {
    const passwordHash = await this.hashPassword(newPassword);
    await this.usersRepository.update({ id }, { password: passwordHash });
  }

  async remove(id: number, currentUserId: number): Promise<void> {
    if (id === currentUserId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    const user = await this.findById(id);
    if (user.role === UserRole.ADMIN) {
      const admins = await this.countAdmins();
      if (admins <= 1) {
        throw new ConflictException('Cannot delete the last administrator');
      }
    }
    await this.usersRepository.remove(user);
  }

  private sanitize(user: User): SafeUser {
    const { password: _password, ...safe } = user;
    return safe;
  }
}
