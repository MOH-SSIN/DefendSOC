import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable shutdown hooks for graceful shutdown
  app.enableShutdownHooks();

  // Enforce consistent API routing for Frontend reverse proxy
  app.setGlobalPrefix('api/v1');

  // Strict Payload Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,              // Strips parameters not declared in the DTO
      forbidNonWhitelisted: true,  // Throws 400 if client sends extra fields
      transform: true,              // Automatically converts query strings to primitive types
    }),
  );

  //middleware
  app.use(cookieParser());

  // CORS configuration for local React Vite client
  app.enableCors({
    origin: process.env.VITE_FRONTEND_URL || 'http://localhost:3177',
    credentials: true,
  });

  const port = process.env.BACKEND_PORT || 3166;
  await app.listen(port);
  console.log(`Backend is running on http://localhost:${port}/api/v1`);
}
bootstrap();