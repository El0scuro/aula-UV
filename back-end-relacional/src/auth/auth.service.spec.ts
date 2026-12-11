import type { Repository } from 'typeorm';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Administrador } from '../administrador/administrador.entity.js';
import { Estudiante } from '../estudiante/estudiante.entity.js';
import { Secretaria } from '../secretaria/secretaria.entity.js';
import { hashPassword } from './auth.crypto.js';
import { AuthService } from './auth.service.js';

function createService() {
  const studentFindOneBy = vi.fn();
  const studentCreate = vi.fn((data: Partial<Estudiante>) => data);
  const studentSave = vi.fn();
  const secretaryFindOneBy = vi.fn();
  const secretarySave = vi.fn();
  const administratorFindOneBy = vi.fn();
  const administratorSave = vi.fn();
  const students = {
    findOneBy: studentFindOneBy,
    create: studentCreate,
    save: studentSave,
  } as unknown as Repository<Estudiante>;
  const secretaries = {
    findOneBy: secretaryFindOneBy,
    save: secretarySave,
  } as unknown as Repository<Secretaria>;
  const administrators = {
    findOneBy: administratorFindOneBy,
    save: administratorSave,
  } as unknown as Repository<Administrador>;

  return {
    service: new AuthService(students, secretaries, administrators),
    studentFindOneBy,
    studentCreate,
    studentSave,
    secretaryFindOneBy,
    secretarySave,
    administratorFindOneBy,
    administratorSave,
  };
}

function tokenPayload(accessToken: string) {
  const encodedPayload = accessToken.split('.')[0];
  return JSON.parse(
    Buffer.from(encodedPayload, 'base64url').toString('utf8'),
  ) as Record<string, unknown>;
}

describe('AuthService', () => {
  it('checks only the student repository and includes student claims in the JWT', async () => {
    const {
      service,
      studentFindOneBy,
      secretaryFindOneBy,
      administratorFindOneBy,
    } = createService();
    studentFindOneBy.mockResolvedValue({
      Correo: 'alumna@alumnos.uv.cl',
      Nombre: 'Alumna UV',
      Contrasena: hashPassword('clave-segura'),
      Generacion: 2024,
    });

    const session = await service.login({
      correo: 'alumna@alumnos.uv.cl',
      contrasena: 'clave-segura',
      rol: 'estudiante',
    });

    expect(studentFindOneBy).toHaveBeenCalledWith({
      Correo: 'alumna@alumnos.uv.cl',
    });
    expect(secretaryFindOneBy).not.toHaveBeenCalled();
    expect(administratorFindOneBy).not.toHaveBeenCalled();
    expect(tokenPayload(session.accessToken)).toMatchObject({
      nombre: 'Alumna UV',
      correo: 'alumna@alumnos.uv.cl',
      rol: 'estudiante',
      generacion: 2024,
    });
  });

  it('returns secretary name, email and location with the JWT role claim', async () => {
    const {
      service,
      studentFindOneBy,
      secretaryFindOneBy,
      administratorFindOneBy,
    } = createService();
    secretaryFindOneBy.mockResolvedValue({
      Correo: 'secretaria@uv.cl',
      Nombre: 'Secretaria UV',
      Sede: 'Valparaiso',
      Contrasena: hashPassword('clave-segura'),
    });

    const session = await service.login({
      correo: 'secretaria@uv.cl',
      contrasena: 'clave-segura',
      rol: 'secretaria',
    });

    expect(session).toMatchObject({
      nombre: 'Secretaria UV',
      correo: 'secretaria@uv.cl',
      sede: 'Valparaiso',
      accessToken: expect.any(String),
    });
    expect(session).not.toHaveProperty('rol');
    expect(tokenPayload(session.accessToken)).toMatchObject({
      nombre: 'Secretaria UV',
      correo: 'secretaria@uv.cl',
      rol: 'secretaria',
      sede: 'Valparaiso',
    });
    expect(studentFindOneBy).not.toHaveBeenCalled();
    expect(administratorFindOneBy).not.toHaveBeenCalled();
  });

  it('returns administrator name, email and location with the JWT role claim', async () => {
    const {
      service,
      studentFindOneBy,
      secretaryFindOneBy,
      administratorFindOneBy,
    } = createService();
    administratorFindOneBy.mockResolvedValue({
      Correo: 'admin@uv.cl',
      Nombre: 'Administrador UV',
      Sede: 'Valparaiso',
      Contrasena: hashPassword('clave-segura'),
    });

    const session = await service.login({
      correo: 'admin@uv.cl',
      contrasena: 'clave-segura',
      rol: 'administrador',
    });

    expect(session).toMatchObject({
      nombre: 'Administrador UV',
      correo: 'admin@uv.cl',
      sede: 'Valparaiso',
      accessToken: expect.any(String),
    });
    expect(session).not.toHaveProperty('rol');
    expect(tokenPayload(session.accessToken)).toMatchObject({
      nombre: 'Administrador UV',
      correo: 'admin@uv.cl',
      rol: 'administrador',
      sede: 'Valparaiso',
    });
    expect(studentFindOneBy).not.toHaveBeenCalled();
    expect(secretaryFindOneBy).not.toHaveBeenCalled();
  });

  it('stores student registration data without returning a session', async () => {
    const { service, studentCreate, studentSave } = createService();

    const result = await service.registerStudent({
      nombre: 'Nueva Estudiante',
      correo: 'nueva.estudiante@estudiantes.uv.cl',
      contrasena: 'clave-segura',
      confirmacion: 'clave-segura',
      generacion: new Date().getFullYear(),
    });

    expect(result).toBeUndefined();
    const createdStudent = studentCreate.mock.results[0].value;
    expect(createdStudent).toMatchObject({
      Correo: 'nueva.estudiante@estudiantes.uv.cl',
      Nombre: 'Nueva Estudiante',
      Generacion: new Date().getFullYear(),
    });
    expect(createdStudent).not.toHaveProperty('Sede');
    expect(createdStudent.Contrasena).toMatch(/^scrypt\$/);
    expect(studentSave).toHaveBeenCalledWith(createdStudent);
  });

  it.each([
    [
      { nombre: '', correo: 'nueva.estudiante@estudiantes.uv.cl', contrasena: 'clave-segura', confirmacion: 'clave-segura', generacion: new Date().getFullYear() },
      'Debes ingresar tu nombre completo.',
    ],
    [
      { nombre: 'N'.repeat(81), correo: 'nueva.estudiante@estudiantes.uv.cl', contrasena: 'clave-segura', confirmacion: 'clave-segura', generacion: new Date().getFullYear() },
      'El nombre no puede tener más de 80 caracteres.',
    ],
    [
      { nombre: 'Nueva Estudiante', correo: 'nueva@alumnos.uv.cl', contrasena: 'clave-segura', confirmacion: 'clave-segura', generacion: new Date().getFullYear() },
      'El correo debe usar el formato nombre.apellido@estudiantes.uv.cl.',
    ],
    [
      { nombre: 'Nueva Estudiante', correo: 'nueva.estudiante@estudiantes.uv.cl', contrasena: 'x', confirmacion: 'x', generacion: new Date().getFullYear() },
      'La contraseña debe tener entre 6 y 128 caracteres.',
    ],
    [
      { nombre: 'Nueva Estudiante', correo: 'nueva.estudiante@estudiantes.uv.cl', contrasena: 'clave-segura', confirmacion: 'clave-segura', generacion: 1999 },
      `La generación debe ser un año completo entre 2000 y ${new Date().getFullYear()}.`,
    ],
    [
      { nombre: 'Nueva Estudiante', correo: 'nueva.estudiante@estudiantes.uv.cl', contrasena: 'clave-segura', confirmacion: 'otra-clave', generacion: new Date().getFullYear() },
      'Las contraseñas no coinciden.',
    ],
  ])('rejects invalid student registration data', async (data, message) => {
    const { service } = createService();

    await expect(service.registerStudent(data)).rejects.toThrow(message);
  });

  it('rejects a student email already used by another role', async () => {
    const {
      service,
      administratorFindOneBy,
    } = createService();
    administratorFindOneBy.mockResolvedValue({
      Correo: 'nueva.estudiante@estudiantes.uv.cl',
    });

    let error: unknown;
    try {
      await service.registerStudent({
        nombre: 'Nueva Estudiante',
        correo: 'nueva.estudiante@estudiantes.uv.cl',
        contrasena: 'clave-segura',
        confirmacion: 'clave-segura',
        generacion: new Date().getFullYear(),
      });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(ConflictException);
    if (error instanceof ConflictException) {
      expect(error.getStatus()).toBe(409);
      expect(error.message).toBe(
        'Ese correo ya está registrado en otra cuenta. Usa un correo distinto.',
      );
    }
  });
});
