import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import cookieParser from 'cookie-parser';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { corsOriginCallback } from './common/utils/allowed-origins.js';
import { ChatIoAdapter } from './common/adapters/chat-io.adapter.js';
import { WsJwtGuard } from './common/guards/ws-jwt.guard.js';

async function bootstrap() {
	// const app = await NestFactory.create(AppModule);
	const app = await NestFactory.create<NestExpressApplication>(
		AppModule);

  app.enableShutdownHooks();

  app.setGlobalPrefix('api/v1');

	// Expose uploaded avatars through HTTP
	app.useStaticAssets(
		join(process.cwd(), 'uploads'),
		{
			prefix: '/uploads/',
		},
	);

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);

	app.use(cookieParser());
	app.useWebSocketAdapter(new ChatIoAdapter(app, app.get(WsJwtGuard)));

	// trust proxy for rate limiting
	app.set('trust proxy', 1);

  app.disable('x-powered-by');

	// Use the same explicit origin allowlist for HTTP and Socket.IO.
	app.enableCors({
		origin: corsOriginCallback,
		credentials: true,
	});

	const port = process.env.BACKEND_NEST_PORT || 3166;
	await app.listen(port);
	console.log(`Backend is running on http://localhost:${port}/api/v1/health`);
}
bootstrap();
