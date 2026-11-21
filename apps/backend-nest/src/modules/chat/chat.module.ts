import { Module } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatGateway } from './chat.gateway.js';
import { createWsJwtMiddleware } from '../../common/guards/ws-jwt.guard.js';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [ChatController],
  providers: [
    ChatService,
    ChatGateway,
    {
      provide: 'WS_JWT_MIDDLEWARE',
      useFactory: createWsJwtMiddleware,
      inject: [JwtService],
    },
  ],
  exports: [ChatService, ChatGateway, 'WS_JWT_MIDDLEWARE'],
})
export class ChatModule {}