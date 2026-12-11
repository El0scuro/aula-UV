import type {
  ClassBlock,
  Room,
  RoomReportItem,
  SecretaryAccount,
  Session,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4002/api';
const RELATIONAL_API_URL =
  process.env.NEXT_PUBLIC_RELATIONAL_API_URL ?? 'http://localhost:4001/api';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface LoginResponse {
  nombre: string;
  correo: string;
  rol?: 'estudiante' | 'secretaria' | 'administrador';
  generacion?: number | null;
  sede?: string;
  accessToken: string;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  baseUrl = API_URL,
): Promise<T> {
  let session: Session | null = null;
  if (typeof window !== 'undefined') {
    try {
      session = JSON.parse(
        localStorage.getItem('aula_uv_session') ?? 'null',
      ) as Session | null;
    } catch {
      session = null;
    }
  }

  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let message = `Error ${response.status} al consultar el servidor.`;

    try {
      const body = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) message = body.message.join(' ');
      if (typeof body.message === 'string') message = body.message;
    } catch {}

    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export const aulaApi = {
  iniciarSesion: (data: {
    correo: string;
    contrasena: string;
    rol: 'estudiante' | 'secretaria' | 'administrador';
  }) =>
    request<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      RELATIONAL_API_URL,
    ),

  registrarEstudiante: (data: {
    nombre: string;
    correo: string;
    contrasena: string;
    confirmacion: string;
    generacion: number;
  }) =>
    request<void>(
      '/auth/registro/estudiante',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      RELATIONAL_API_URL,
    ),

  recuperarContrasena: (correo: string) =>
    request<{ message?: string }>(
      '/auth/recuperar-contrasena',
      {
        method: 'POST',
        body: JSON.stringify({ correo }),
      },
      RELATIONAL_API_URL,
    ),

  clases: () => request<ClassBlock[]>('/clases'),
  crearClase: (data: Omit<ClassBlock, 'id' | 'sala'>) =>
    request<ClassBlock>('/seccion', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  actualizarClase: (
    id: string,
    data: Partial<Omit<ClassBlock, 'id' | 'sala'>>,
  ) =>
    request<ClassBlock>(`/clases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  eliminarClase: (id: string) =>
    request<{ deleted: boolean }>(`/seccion/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  salas: () => request<Room[]>('/salas'),
  crearSala: (data: Omit<Room, 'id'>) =>
    request<Room>('/sala', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  actualizarSala: (id: string, data: Partial<Omit<Room, 'id'>>) =>
    request<Room>(`/salas/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  eliminarSala: (id: string) =>
    request<{ deleted: boolean }>(`/sala/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  reportes: () => request<RoomReportItem[]>('/reporte'),

  secretarias: () =>
    request<SecretaryAccount[]>('/secretarias', undefined, RELATIONAL_API_URL),
  crearSecretaria: (data: {
    nombre: string;
    correo: string;
    contrasena: string;
    sede: string;
  }) =>
    request<SecretaryAccount>(
      '/secretarias',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      RELATIONAL_API_URL,
    ),
  actualizarSecretaria: (
    correo: string,
    data: { nombre: string; sede: string; contrasena?: string },
  ) =>
    request<SecretaryAccount>(
      `/secretarias/${encodeURIComponent(correo)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      RELATIONAL_API_URL,
    ),
  eliminarSecretaria: (correo: string) =>
    request<{ deleted: boolean }>(
      `/secretarias/${encodeURIComponent(correo)}`,
      { method: 'DELETE' },
      RELATIONAL_API_URL,
    ),
};
