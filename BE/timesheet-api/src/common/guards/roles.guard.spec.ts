import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';

const mockContext = (role: string) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext);

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => { reflector = new Reflector(); guard = new RolesGuard(reflector); });

  it('allows access when no roles required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(mockContext('employee'))).toBe(true);
  });

  it('allows access when role matches', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['supervisor']);
    expect(guard.canActivate(mockContext('supervisor'))).toBe(true);
  });

  it('denies access when role does not match', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['supervisor']);
    expect(guard.canActivate(mockContext('employee'))).toBe(false);
  });

  it('allows access when user role is one of multiple required roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['supervisor', 'admin']);
    expect(guard.canActivate(mockContext('admin'))).toBe(true);
  });
});
