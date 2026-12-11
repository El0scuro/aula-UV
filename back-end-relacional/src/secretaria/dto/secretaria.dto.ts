export class SecretariaDto {
  nombre!: string;
  correo!: string;
  contrasena!: string;
  sede!: string;
}

export class ActualizarSecretariaDto {
  nombre?: string;
  contrasena?: string;
  sede?: string;
}
