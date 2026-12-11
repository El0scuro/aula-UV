import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdministratorGuard } from '../auth/auth.guard.js';
import { Administrador } from '../administrador/administrador.entity.js';
import { Estudiante } from '../estudiante/estudiante.entity.js';
import { SecretariaController } from './secretaria.controller.js';
import { Secretaria } from './secretaria.entity.js';
import { SecretariaService } from './secretaria.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Secretaria], 'secretaria'),
    TypeOrmModule.forFeature([Estudiante], 'estudiante'),
    TypeOrmModule.forFeature([Administrador], 'administrador'),
  ],
  controllers: [SecretariaController],
  providers: [SecretariaService, AdministratorGuard],
  exports: [SecretariaService],
})
export class SecretariaModule {}
