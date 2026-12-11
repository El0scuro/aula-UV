import type { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Administrador } from '../administrador/administrador.entity.js';
import { Estudiante } from '../estudiante/estudiante.entity.js';
import { verifyPassword } from '../auth/auth.crypto.js';
import { Secretaria } from './secretaria.entity.js';
import { SecretariaService } from './secretaria.service.js';

function createService() {
  const secretaryFindOneBy = vi.fn();
  const secretarySave = vi.fn((account: Secretaria) => account);
  const secretaryDelete = vi.fn();
  const secretaries = {
    findOneBy: secretaryFindOneBy,
    save: secretarySave,
    delete: secretaryDelete,
  } as unknown as Repository<Secretaria>;
  const students = {} as Repository<Estudiante>;
  const administrators = {} as Repository<Administrador>;

  return {
    service: new SecretariaService(secretaries, students, administrators),
    secretaryFindOneBy,
    secretarySave,
    secretaryDelete,
  };
}

describe('SecretariaService account management', () => {
  it('updates secretary fields and hashes a provided password', async () => {
    const { service, secretaryFindOneBy, secretarySave } = createService();
    secretaryFindOneBy.mockResolvedValue({
      Correo: 'secretaria@uv.cl',
      Nombre: 'Nombre anterior',
      Sede: 'Valparaíso',
      Contrasena: 'hash-anterior',
    });

    await expect(
      service.update('SECRETARIA@UV.CL', {
        nombre: '  Nombre nuevo ',
        sede: '  Santiago ',
        contrasena: 'nueva-clave',
      }),
    ).resolves.toEqual({
      correo: 'secretaria@uv.cl',
      nombre: 'Nombre nuevo',
      sede: 'Santiago',
      rol: 'secretaria',
    });

    const saved = secretarySave.mock.calls[0][0];
    expect(secretaryFindOneBy).toHaveBeenCalledWith({
      Correo: 'secretaria@uv.cl',
    });
    expect(saved.Contrasena).not.toBe('nueva-clave');
    expect(verifyPassword('nueva-clave', saved.Contrasena)).toBe(true);
  });

  it('leaves the existing password unchanged when none is provided', async () => {
    const { service, secretaryFindOneBy, secretarySave } = createService();
    secretaryFindOneBy.mockResolvedValue({
      Correo: 'secretaria@uv.cl',
      Nombre: 'Nombre anterior',
      Sede: 'Valparaíso',
      Contrasena: 'hash-anterior',
    });

    await service.update('secretaria@uv.cl', { nombre: 'Nombre nuevo' });

    expect(secretarySave.mock.calls[0][0].Contrasena).toBe('hash-anterior');
  });

  it('deletes an existing secretary account', async () => {
    const { service, secretaryDelete } = createService();
    secretaryDelete.mockResolvedValue({ affected: 1 });

    await expect(service.remove('SECRETARIA@UV.CL')).resolves.toEqual({
      deleted: true,
    });
    expect(secretaryDelete).toHaveBeenCalledWith({
      Correo: 'secretaria@uv.cl',
    });
  });

  it('returns 404 when updating or deleting an unknown secretary', async () => {
    const { service, secretaryFindOneBy, secretaryDelete } = createService();
    secretaryFindOneBy.mockResolvedValue(null);
    secretaryDelete.mockResolvedValue({ affected: 0 });

    await expect(
      service.update('ausente@uv.cl', { nombre: 'Nombre' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove('ausente@uv.cl')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
