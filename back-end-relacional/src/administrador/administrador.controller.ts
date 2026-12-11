import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdministratorGuard } from '../auth/auth.guard.js';
import { AdministradorService } from './administrador.service.js';
import { Administrador } from './administrador.entity.js';

@Controller('administradores')
@UseGuards(AdministratorGuard)
export class AdministradorController {
  constructor(private readonly administradorService: AdministradorService) {}

  @Get()
  findAll(): Promise<Partial<Administrador>[]> {
    return this.administradorService.findAll();
  }
}