import { Module } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatGateway } from './chat.gateway.js';
import { createWsJwtMiddleware } from '../../common/guards/ws-jwt.guard.js';

@Module({
  imports: [JwtModule.register({})],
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