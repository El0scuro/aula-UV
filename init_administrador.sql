CREATE DATABASE IF NOT EXISTS `administrador-PW`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `administrador-PW`;

DROP TABLE IF EXISTS `usuario`;

CREATE TABLE `usuario` (
  `Correo` varchar(100) NOT NULL,
  `Nombre` varchar(100) NOT NULL,
  `Sede` varchar(100) NOT NULL,
  `Contrasena` varchar(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`Correo`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `usuario`
  (`Correo`, `Nombre`, `Sede`, `Contrasena`)
VALUES
  ('administrador@uv.cl', 'administrador1', 'valparaiso', 'scrypt$kMoSr61UmK9kSL404zbClQ$pxG-0YTR3OdRZXJ9o4ZheFbQLVrmz5RwVdwmRUoBRhJlS9TfIzXeWZTGMWZhzuTEjC9j9dnzBL6gXYWYEa8BSw');