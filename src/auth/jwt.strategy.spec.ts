import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../users/users.service';
import { UserRole } from '../common/enums/user-role.enum';

describe('JwtStrategy', () => {
  const configService = {
    getOrThrow: jest.fn().mockReturnValue('test-secret'),
    get: jest.fn().mockReturnValue('spec1al-infra'),
  } as unknown as ConfigService;

  const usersService = {
    findById: jest.fn(),
  } as unknown as UsersService;

  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new JwtStrategy(configService, usersService);
  });

  it('uses the current database role instead of the role inside the token', async () => {
    (usersService.findById as jest.Mock).mockResolvedValue({
      id: 5,
      email: 'user@spec1al-infra.io',
      fullName: 'User',
      role: UserRole.DEVOPS,
    });

    const user = await strategy.validate({
      sub: 5,
      email: 'user@spec1al-infra.io',
      role: UserRole.ADMIN,
    });

    expect(user.role).toBe(UserRole.DEVOPS);
    expect(user.id).toBe(5);
  });

  it('rejects tokens for deleted users', async () => {
    (usersService.findById as jest.Mock).mockRejectedValue(new Error('not found'));
    await expect(
      strategy.validate({
        sub: 99,
        email: 'gone@spec1al-infra.io',
        role: UserRole.ADMIN,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
