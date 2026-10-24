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
    private readonly prisma: PrismaService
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

  @SubscribeMessage('join_channel')
  handleJoinChannel(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { channelId: string }
  ) {
    if (!payload.channelId) return;

    client.join(payload.channelId);

    client.to(payload.channelId).emit('user.joined', {
      userId: client.data.userId,
      channelId: payload.channelId
    });
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { channelId: string; content: string }
  ): Promise<void> {
    if (!payload.channelId || !payload.content) return;

    try {
      // Saves directly to the Channel-based Message table
      const savedMessage = await this.prisma.message.create({
        data: {
          senderId: client.data.userId,
          channelId: payload.channelId,
          content: payload.content,
        },
        include: {
          sender: {
            select: { id: true, username: true, avatarUrl: true }
          }
        }
      });

      // Broadcasts strictly to the channel room, syncing all tabs
      this.server.to(payload.channelId).emit('new.message', savedMessage);

    } catch (error) {
      console.error('❌ Failed to save message:', error);
      client.emit('error', { message: 'Message failed to send. Please try again.' });
    }
  }
}