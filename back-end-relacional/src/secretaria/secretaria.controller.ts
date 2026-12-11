import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdministratorGuard } from '../auth/auth.guard.js';
import {
  ActualizarSecretariaDto,
  SecretariaDto,
} from './dto/secretaria.dto.js';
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

  @Patch(':correo')
  update(
    @Param('correo') correo: string,
    @Body() data: ActualizarSecretariaDto,
  ) {
    return this.secretariaService.update(correo, data);
  }

  @Delete(':correo')
  remove(@Param('correo') correo: string) {
    return this.secretariaService.remove(correo);
  }
}
