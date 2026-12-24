import { Reflector } from '@nestjs/core';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { UserRole } from './../enums/user-role.enum';
import { JwtAuthGuard } from './jwt-auth.guard';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

function contextWithUser(user?: unknown): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows routes without @Roles metadata', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(contextWithUser())).toBe(true);
  });

  it('allows a user whose role is permitted', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.ADMIN, UserRole.DEVOPS]);
    expect(
      guard.canActivate(contextWithUser({ id: 1, role: UserRole.DEVOPS })),
    ).toBe(true);
  });

  it('rejects a VIEWER on an ADMIN/DEVOPS endpoint', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.ADMIN, UserRole.DEVOPS]);
    expect(() =>
      guard.canActivate(contextWithUser({ id: 2, role: UserRole.VIEWER })),
    ).toThrow(ForbiddenException);
  });

  it('rejects when no authenticated user is attached', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN]);
    expect(() => guard.canActivate(contextWithUser(undefined))).toThrow(
      ForbiddenException,
    );
  });
});

describe('JwtAuthGuard', () => {
  it('allows @Public routes without authentication', () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) =>
      key === IS_PUBLIC_KEY ? true : undefined,
    );
    const guard = new JwtAuthGuard(reflector);
    expect(guard.canActivate(contextWithUser())).toBe(true);
  });

  it('rejects requests without an authenticated user', () => {
    const guard = new JwtAuthGuard(new Reflector());
    expect(() => guard.handleRequest(null, null)).toThrow(UnauthorizedException);
  });
});
