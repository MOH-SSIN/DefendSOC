import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as wsJwtGuard from '../../common/guards/ws-jwt.guard.js';
import { SendMessageInChannelDto } from './dto/send-message_in_channel.dto.js';
import { ChatService } from './chat.service.js';
import { UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { WsAllExceptionsFilter } from '../../common/filters/all-exceptions.filter.js';
import { WsUser } from '../../common/decorators/ws-user.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { OnEvent } from '@nestjs/event-emitter';

@UseFilters(new WsAllExceptionsFilter())
@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Maps userId -> Set of socket IDs
  private activeSessions = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
  ) { }

  afterInit(server: Server) {
    server.use(wsJwtGuard.createWsJwtMiddleware(this.jwtService));
    console.log('🛡️ Chat Gateway initialized and secured.');
  }

  // STEP 2: Connection Lifecycle
  async handleConnection(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data.userId;

    // 1. Map the multi-tab session
    let userSessions = this.activeSessions.get(userId);
    if (!userSessions) {
      userSessions = new Set<string>();
      this.activeSessions.set(userId, userSessions);
    }
    userSessions.add(client.id);

    // 2. Join the Personal Notification Room
    const personalRoom = `user_${userId}`;
    client.join(personalRoom);

    // ==========================================
    // 3. THE DATABASE QUERY: Synchronize Rooms
    // ==========================================
    try {
      // Query PostgreSQL to find every channel this user has access to
      const memberships = await this.prisma.channelMember.findMany({
        where: { userId: userId },
        select: { channelId: true },
      });

      // Loop through the database results and join the Socket.io rooms
      for (const membership of memberships) {
        client.join(membership.channelId);
        console.log(`📂 User [${userId}] auto-joined channel [${membership.channelId}]`);
      }

      console.log(`🔌 Client connected: [Socket: ${client.id}] -> [User: ${userId}]`);
      console.log(`📂 User [${userId}] auto-joined ${memberships.length} active channels.`);

    } catch (error) {
      console.error(`❌ Failed to sync channels for user [${userId}]`, error);
    }
  }

  handleDisconnect(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data.userId;
    const userSessions = this.activeSessions.get(userId);

    if (userSessions) {
      userSessions.delete(client.id);
      if (userSessions.size === 0) {
        this.activeSessions.delete(userId);
        console.log(`📴 User [${userId}] closed all tabs. Offline.`);
      }
    }
  }

  // ⚡ THE BRIDGE: This event listener allows the FriendshipsService to emit a notification event, 
  // which is then caught here and broadcasted to the appropriate user's personal room. This 
  // decouples the friendship logic from the chat gateway, allowing for cleaner architecture and easier testing.
  @OnEvent('notification.dispatch')
  handleNotificationDispatch(payload: { targetUserId: string; notification: any }) {
    const personalRoom = `user_${payload.targetUserId}`;
    console.log(`📡 Internal Event Caught! Emitting live alert to room: [${personalRoom}]`);
    this.server.to(personalRoom).emit('new.notification', payload.notification);
  }

  // @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  // @SubscribeMessage('send_message')
  // async handleSendMessage(
  //   @CurrentUser() userId: string, // <-- Using the new decorator!
  //   @MessageBody() payload: SendMessageInChannelDto,
  //   @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket // Keep client only for emitting errors back
  // ) {
  //   try {
  //     console.log(`✉️ User [${userId}] is sending a message to channel [${payload.channelId}]`);

  //     // 1. Verify channel membership
  //     const membership = await this.prisma.channelMember.findFirst({
  //       where: {
  //         channelId: payload.channelId,
  //         userId: userId // <-- Used here
  //       },
  //     });

  //     if (!membership) {
  //       client.emit('new.error', {
  //         status: 'FORBIDDEN',
  //         message: 'You are not an active member of this channel.'
  //       });
  //       return { success: false, error: 'Forbidden: Not a member' };
  //     }

  //     // check if the user is allowed to send messages (like not broken, not banned)
  //     if (membership.isMuted) {
  //       client.emit('new.error', {
  //         status: 'FORBIDDEN',
  //         message: 'You are muted in this channel and cannot send messages.'
  //       });
  //       return { success: false, error: 'Forbidden: Muted' };
  //     }

  //     // 2. Persist message in PostgreSQL
  //     const newMessage = await this.prisma.message.create({
  //       data: {
  //         channelId: payload.channelId,
  //         senderId: client.data.userId,
  //         content: payload.content.trim(),
  //       },
  //       include: {
  //         sender: {
  //           select: { id: true, username: true, avatarUrl: true },
  //         },
  //       },
  //     });

  //     // 3. Broadcast strictly to the channel room
  //     this.server.to(payload.channelId).emit('new.message', newMessage);

  //     // 4. Return acknowledgment back to the sender
  //     return { success: true, messageId: newMessage.id };

  //   } catch (error) {
  //     client.emit('new.error', {
  //       status: 'INTERNAL_ERROR',
  //       message: 'Could not send message. Please verify channel ID.'
  //     });
  //     return { success: false, error: 'Internal server error' };
  //   }
  // }
}