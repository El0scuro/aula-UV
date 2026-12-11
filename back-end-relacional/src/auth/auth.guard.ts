import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { verifyAccessToken } from './auth.crypto.js';

@Injectable()
export class AdministratorGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<{ headers?: { authorization?: string } }>();
    const [scheme, token, extra] = (request.headers?.authorization ?? '').split(
      ' ',
    );
    if (scheme !== 'Bearer' || !token || extra !== undefined) {
      throw new UnauthorizedException('Se requiere un token Bearer válido.');
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      throw new UnauthorizedException('El token no es válido o ha expirado.');
    }
    if (payload.rol !== 'administrador') {
      throw new ForbiddenException(
        'Se requieren permisos de administrador.',
      );
    }

    return true;
  }
}
