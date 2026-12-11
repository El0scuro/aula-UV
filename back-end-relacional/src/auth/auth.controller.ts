import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(
    @Body()
    data: {
      correo: string;
      contrasena: string;
      rol: 'estudiante' | 'secretaria' | 'administrador';
    },
  ) {
    return this.authService.login(data);
  }

  @Post('registro/estudiante')
  registerStudent(
    @Body()
    data: {
      nombre: string;
      correo: string;
      contrasena: string;
      confirmacion: string;
      generacion: number;
    },
  ) {
    return this.authService.registerStudent(data);
  }

  @Post('recuperar-contrasena')
  recoverPassword(@Body() data: { correo: string }) {
    return this.authService.recoverPassword(data);
  }
}
