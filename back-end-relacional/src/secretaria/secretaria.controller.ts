import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AdministratorGuard } from '../auth/auth.guard.js';
import { SecretariaDto } from './dto/secretaria.dto.js';
import { SecretariaService } from './secretaria.service.js';

@Controller('secretarias')
@UseGuards(AdministratorGuard)
export class SecretariaController {
  constructor(private readonly secretariaService: SecretariaService) {}

  @Get()
  findAll() {
    return this.secretariaService.findAll();
  }

  @Post()
  create(@Body() data: SecretariaDto) {
    return this.secretariaService.create(data);
  }
}
