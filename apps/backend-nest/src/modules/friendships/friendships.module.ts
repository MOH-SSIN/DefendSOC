import { Module } from '@nestjs/common';
import { FriendshipsController } from './friendships.controller.js';
import { FriendshipsService } from './friendships.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { ChatModule } from '../chat/chat.module.js';

@Module({
  controllers: [FriendshipsController],
  providers: [FriendshipsService],
  imports: [PrismaModule, ChatModule]
})
export class FriendshipsModule {}
