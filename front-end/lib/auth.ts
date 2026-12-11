import { ApiError, aulaApi } from './api';
import type { LoginResponse } from './api';
import type { Role, Session } from './types';

const SESSION_KEY = 'aula_uv_session';

export type AuthResult =
  | { ok: true; session: Session }
  | { ok: false; message: string };

export type ActionResult = {
  ok: boolean;
  message: string;
};

interface TokenClaims {
  sub?: string;
  correo?: string;
  nombre?: string;
  rol?: Role;
  generacion?: number | null;
  sede?: string;
  exp?: number;
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function decodeTokenClaims(token?: string): TokenClaims | null {
  if (!token) return null;
  const [encodedPayload] = token.split('.');
  if (!encodedPayload) return null;

  try {
    return JSON.parse(decodeBase64Url(encodedPayload)) as TokenClaims;
  } catch {
    return null;
  }
}

function buildSessionFromLogin(
  response: LoginResponse,
  fallbackRole: Role,
): Session {
  const claims = decodeTokenClaims(response.accessToken);
  return {
    nombre: response.nombre || claims?.nombre || 'Usuario UV',
    correo: response.correo || claims?.correo || '',
    rol: response.rol ?? claims?.rol ?? fallbackRole,
    generacion: response.generacion ?? claims?.generacion ?? undefined,
    sede: response.sede ?? claims?.sede ?? undefined,
    accessToken: response.accessToken,
  };
}

function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'No se pudo conectar con el servidor.';
}

export async function loginPublic(
  correo: string,
  contrasena: string,
  rol: 'estudiante' | 'secretaria',
): Promise<AuthResult> {
  try {
    const response = await aulaApi.iniciarSesion({ correo, contrasena, rol });
    const session = buildSessionFromLogin(response, rol);

    if (session.rol === 'administrador') {
      return {
        ok: false,
        message: 'Esta cuenta utiliza el acceso exclusivo de administración.',
      };
    }

    return { ok: true, session: saveSession(session) };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function loginAdmin(
  correo: string,
  contrasena: string,
): Promise<AuthResult> {
  try {
    const response = await aulaApi.iniciarSesion({
      correo,
      contrasena,
      rol: 'administrador',
    });
    const session = buildSessionFromLogin(response, 'administrador');

    if (session.rol !== 'administrador') {
      return {
        ok: false,
        message: 'Esta cuenta no tiene permisos de administrador.',
      };
    }

    return { ok: true, session: saveSession(session) };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function registerStudent(data: {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmacion: string;
  generacion: number;
}): Promise<ActionResult & { session?: Session }> {
  try {
    await aulaApi.registrarEstudiante(data);
    const loginResult = await loginPublic(
      data.correo,
      data.contrasena,
      'estudiante',
    );

    if (loginResult.ok) {
      return {
        ok: true,
        message: 'Cuenta creada correctamente.',
        session: loginResult.session,
      };
    }

    return {
      ok: true,
      message: 'Cuenta creada correctamente. Ya puedes iniciar sesión.',
    };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function requestPasswordRecovery(
  correo: string,
): Promise<ActionResult> {
  try {
    const response = await aulaApi.recuperarContrasena(correo);
    return {
      ok: true,
      message:
        response?.message ??
        'Si el correo está registrado, recibirás instrucciones de recuperación.',
    };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;

  try {
    const session = JSON.parse(
      localStorage.getItem(SESSION_KEY) ?? 'null',
    ) as Session | null;
    if (!session) return null;

    const claims = decodeTokenClaims(session.accessToken);
    if (claims?.exp && claims.exp <= Math.floor(Date.now() / 1000)) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}
