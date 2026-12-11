import { createHmac } from 'node:crypto';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, describe, expect, it } from 'vitest';
import { createAccessToken } from './auth.crypto.js';
import { AdministratorGuard } from './auth.guard.js';

const TEST_SECRET = 'test-auth-token-secret';
const originalSecret = process.env.AUTH_TOKEN_SECRET;

function contextFor(authorization?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  } as ExecutionContext;
}

function createExpiredToken(): string {
  const encodedPayload = Buffer.from(
    JSON.stringify({
      sub: 'usuario@uv.cl',
      correo: 'usuario@uv.cl',
      nombre: 'Usuario UV',
      rol: 'estudiante',
      exp: Math.floor(Date.now() / 1000) - 1,
    }),
  ).toString('base64url');
  const signature = createHmac('sha256', TEST_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

describe('AdministratorGuard', () => {
  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_TOKEN_SECRET;
    } else {
      process.env.AUTH_TOKEN_SECRET = originalSecret;
    }
  });

  it('allows a token with a valid signature and expiration', () => {
    process.env.AUTH_TOKEN_SECRET = TEST_SECRET;
    const token = createAccessToken({
      sub: 'usuario@uv.cl',
      correo: 'usuario@uv.cl',
      nombre: 'Usuario UV',
      rol: 'administrador',
    });

    expect(
      new AdministratorGuard().canActivate(contextFor(`Bearer ${token}`)),
    ).toBe(true);
  });

  it.each([
    ['an invalid signature', 'eyJzdWIiOiJ1c3VhcmlvQHV2LmNsIn0.invalid'],
    ['an expired token', ''],
  ])('rejects a token with %s', (_description, token) => {
    process.env.AUTH_TOKEN_SECRET = TEST_SECRET;
    const presentedToken = token || createExpiredToken();

    expect(() =>
      new AdministratorGuard().canActivate(
        contextFor(`Bearer ${presentedToken}`),
      ),
    ).toThrow(UnauthorizedException);
  });

  it('rejects requests without a Bearer token', () => {
    expect(() => new AdministratorGuard().canActivate(contextFor())).toThrow(
      UnauthorizedException,
    );
  });

  it.each(['estudiante', 'secretaria'] as const)(
    'rejects a valid token with the %s role',
    (rol) => {
      process.env.AUTH_TOKEN_SECRET = TEST_SECRET;
      const token = createAccessToken({
        sub: 'usuario@uv.cl',
        correo: 'usuario@uv.cl',
        nombre: 'Usuario UV',
        rol,
      });

      expect(() =>
        new AdministratorGuard().canActivate(contextFor(`Bearer ${token}`)),
      ).toThrow(ForbiddenException);
    },
  );
});
