import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AdministradorModule } from './administrador/administrador.module.js';
import { EstudianteModule } from './estudiante/estudiante.module.js';
import { SecretariaModule } from './secretaria/secretaria.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config: Record<string, unknown>) => {
        const secret = config.AUTH_TOKEN_SECRET;
        if (typeof secret !== 'string' || secret.trim().length === 0) {
          const message =
            'AUTH_TOKEN_SECRET es requerido. Crealo o agregale un valor antes de inicializar el back-end relacional.';
          Logger.error(message);
          throw new Error(message);
        }
        return config;
      },
    }),
    AdministradorModule,
    EstudianteModule,
    SecretariaModule,
    AuthModule,
    TypeOrmModule.forRootAsync({
      name: 'estudiante',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('ESTUDIANTE_DB_HOST'),
        port: config.get<number>('ESTUDIANTE_DB_PORT'),
        username: config.get<string>('ESTUDIANTE_DB_USER'),
        password: config.get<string>('ESTUDIANTE_DB_PASSWORD'),
        database: config.get<string>('ESTUDIANTE_DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    TypeOrmModule.forRootAsync({
      name: 'secretaria',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('SECRETARIA_DB_HOST'),
        port: config.get<number>('SECRETARIA_DB_PORT'),
        username: config.get<string>('SECRETARIA_DB_USER'),
        password: config.get<string>('SECRETARIA_DB_PASSWORD'),
        database: config.get<string>('SECRETARIA_DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    TypeOrmModule.forRootAsync({
      name: 'administrador',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('ADMINISTRADOR_DB_HOST'),
        port: config.get<number>('ADMINISTRADOR_DB_PORT'),
        username: config.get<string>('ADMINISTRADOR_DB_USER'),
        password: config.get<string>('ADMINISTRADOR_DB_PASSWORD'),
        database: config.get<string>('ADMINISTRADOR_DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
