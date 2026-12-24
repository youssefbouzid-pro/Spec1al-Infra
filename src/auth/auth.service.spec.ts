import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { UserRole } from '../common/enums/user-role.enum';

describe('AuthService', () => {
  let service: AuthService;

  const usersService = {
    count: jest.fn(),
    createInitialAdmin: jest.fn(),
    findByEmailWithPassword: jest.fn(),
    verifyPassword: jest.fn(),
    findByIdWithPassword: jest.fn(),
    setPassword: jest.fn(),
    findById: jest.fn(),
    updateProfile: jest.fn(),
  };

  const jwtService = { sign: jest.fn() };
  const configService = {
    get: jest.fn((key: string, defaultValue?: string) =>
      key === 'JWT_EXPIRES_IN' ? '1h' : defaultValue,
    ),
  };

  const safeUser = {
    id: 1,
    email: 'admin@spec1al-infra.io',
    fullName: 'Admin',
    role: UserRole.ADMIN,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
    jwtService.sign.mockReturnValue('signed-jwt');
    usersService.verifyPassword.mockImplementation(
      (password: string, hash: string) => bcrypt.compare(password, hash),
    );
    configService.get.mockImplementation((key: string, defaultValue?: string) =>
      key === 'JWT_EXPIRES_IN' ? '1h' : defaultValue,
    );
  });

  describe('registerInitialAdmin', () => {
    it('creates the first ADMIN and returns a JWT', async () => {
      usersService.count.mockResolvedValue(0);
      usersService.createInitialAdmin.mockResolvedValue(safeUser);

      const result = await service.registerInitialAdmin({
        email: 'admin@spec1al-infra.io',
        password: 'StrongPass1',
        fullName: 'Admin',
      });

      expect(usersService.createInitialAdmin).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.ADMIN }),
      );
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 1,
        email: safeUser.email,
        role: UserRole.ADMIN,
      });
      expect(result).toEqual({
        accessToken: 'signed-jwt',
        tokenType: 'Bearer',
        expiresIn: '1h',
        user: safeUser,
      });
    });

    it('rejects registration once any user exists', async () => {
      usersService.count.mockResolvedValue(1);
      await expect(
        service.registerInitialAdmin({
          email: 'other@spec1al-infra.io',
          password: 'StrongPass1',
          fullName: 'Other',
        }),
      ).rejects.toThrow(ConflictException);
      expect(usersService.createInitialAdmin).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns a token and strips the password from the response user', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue({
        ...safeUser,
        password: 'hashed',
      });
      usersService.verifyPassword.mockResolvedValue(true);

      const result = await service.login({
        email: 'admin@spec1al-infra.io',
        password: 'StrongPass1',
      });

      expect(result.accessToken).toBe('signed-jwt');
      expect(result.user).toEqual(safeUser);
      expect('password' in result.user).toBe(false);
    });

    it('rejects unknown email with a generic error', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nobody@x.io', password: 'StrongPass1' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects wrong password', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue({
        ...safeUser,
        password: 'hashed',
      });
      usersService.verifyPassword.mockResolvedValue(false);
      await expect(
        service.login({
          email: 'admin@spec1al-infra.io',
          password: 'WrongPass1',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    it('throws when the current password is incorrect', async () => {
      usersService.findByIdWithPassword.mockResolvedValue({
        ...safeUser,
        password: await bcrypt.hash('OldPass1', 4),
      });
      await expect(
        service.changePassword(1, {
          currentPassword: 'WrongPass1',
          newPassword: 'NewPass2',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(usersService.setPassword).not.toHaveBeenCalled();
    });

    it('updates the password hash when input is valid', async () => {
      usersService.findByIdWithPassword.mockResolvedValue({
        ...safeUser,
        password: await bcrypt.hash('OldPass1', 4),
      });
      await service.changePassword(1, {
        currentPassword: 'OldPass1',
        newPassword: 'NewPass2',
      });
      expect(usersService.setPassword).toHaveBeenCalledWith(1, 'NewPass2');
    });

    it('rejects reusing the current password', async () => {
      usersService.findByIdWithPassword.mockResolvedValue({
        ...safeUser,
        password: await bcrypt.hash('OldPass1', 4),
      });
      await expect(
        service.changePassword(1, {
          currentPassword: 'OldPass1',
          newPassword: 'OldPass1',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
