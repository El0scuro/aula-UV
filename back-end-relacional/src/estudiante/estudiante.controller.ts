import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdministratorGuard } from '../auth/auth.guard.js';
import { EstudianteService } from './estudiante.service.js';
import { Estudiante } from './estudiante.entity.js';

@Controller('estudiantes')
@UseGuards(AdministratorGuard)
export class EstudianteController {
  constructor(private readonly estudianteService: EstudianteService) {}

  @Get()
  findAll(): Promise<Partial<Estudiante>[]> {
    return this.estudianteService.findAll();
  }
}