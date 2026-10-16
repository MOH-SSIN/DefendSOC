import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: process.env.VITE_FRONTEND_URL || 'http://localhost:3177',
    credentials: true,
  });

  const port = process.env.BACKEND_PORT || 3166;
  await app.listen(port);
  console.log(`Backend is running on http://localhost:${port}/api/v1/health`);
}
bootstrap();