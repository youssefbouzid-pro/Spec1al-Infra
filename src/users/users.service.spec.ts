import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';

describe('UsersService', () => {
  let service: UsersService;

  const repository = {
    count: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const configService = {
    get: jest.fn((key: string, fallback?: string) =>
      key === 'BCRYPT_SALT_ROUNDS' ? '4' : fallback,
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: repository },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  it('hashes the password and never returns it when creating a user', async () => {
    repository.findOne.mockResolvedValue(null);
    repository.create.mockImplementation((data) => ({ id: 1, ...data }));
    repository.save.mockImplementation(async (entity) => entity);

    const result = await service.create({
      email: 'New.User@Spec1al-Infra.io',
      password: 'StrongPass1',
      fullName: 'New User',
      role: UserRole.DEVOPS,
    });

    const savedEntity = repository.save.mock.calls[0][0];
    expect(savedEntity.email).toBe('new.user@spec1al-infra.io');
    expect(savedEntity.password).not.toBe('StrongPass1');
    expect(await bcrypt.compare('StrongPass1', savedEntity.password)).toBe(true);
    expect('password' in result).toBe(false);
    expect(result.role).toBe(UserRole.DEVOPS);
  });

  it('rejects duplicate emails with ConflictException', async () => {
    repository.findOne.mockResolvedValue({ id: 1, email: 'taken@x.io' });
    await expect(
      service.create({
        email: 'taken@x.io',
        password: 'StrongPass1',
        fullName: 'Taken',
        role: UserRole.VIEWER,
      }),
    ).rejects.toThrow(ConflictException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('does not create an initial admin when users already exist', async () => {
    repository.count.mockResolvedValue(2);
    await expect(
      service.createInitialAdmin({
        email: 'admin@spec1al-infra.io',
        password: 'StrongPass1',
        fullName: 'Admin',
        role: UserRole.ADMIN,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents changing the role of the last administrator', async () => {
    repository.findOne.mockResolvedValue({
      id: 1,
      email: 'admin@spec1al-infra.io',
      fullName: 'Admin',
      role: UserRole.ADMIN,
    });
    repository.count.mockResolvedValue(1);

    await expect(service.update(1, { role: UserRole.VIEWER })).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('prevents deleting your own account', async () => {
    await expect(service.remove(3, 3)).rejects.toThrow(BadRequestException);
  });

  it('prevents deleting the last administrator', async () => {
    repository.findOne.mockResolvedValue({
      id: 1,
      email: 'admin@spec1al-infra.io',
      fullName: 'Admin',
      role: UserRole.ADMIN,
    });
    repository.count.mockResolvedValue(1);
    await expect(service.remove(1, 2)).rejects.toThrow(ConflictException);
  });
});
