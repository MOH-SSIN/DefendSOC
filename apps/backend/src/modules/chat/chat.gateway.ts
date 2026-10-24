import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import {
  SubscribeMessage,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import * as wsJwtGuard from '../../common/guards/ws-jwt.guard.js';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import { promiseHooks } from 'v8';

@WebSocketGateway({
  namespace: '/chat', // All connections must go to ws://localhost:3000/chat
  cors: {
    origin: '*', // We will lock this down to the Vite frontend URL later
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // THE SESSION DICTIONARY: Maps userId -> Set of socket IDs
  private activeSessions = new Map<string, Set<string>>();

  constructor( // We inject the JWT service and Prisma service for future use
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService
  ) { }

  // STEP 1: Initialization
  afterInit(server: Server) {
    // We hire the bouncer and put him at the door
    server.use(wsJwtGuard.createWsJwtMiddleware());
    console.log('🛡️ Chat Gateway initialized and secured.');
  }

  // STEP 2: Connection Lifecycle
  handleConnection(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data.userId;

    let userSessions = this.activeSessions.get(userId);
    if (!userSessions) {
      userSessions = new Set<string>();
      this.activeSessions.set(userId, userSessions);
    }
    userSessions.add(client.id);

    // Force the user to join a room named after their own ID
    const personalRoom = `user_${userId}`;
    client.join(personalRoom);

    console.log(`🔌 Client connected: [Socket: ${client.id}] -> [User: ${userId}]`);
    console.log(`🔔 User [${userId}] joined their personal notification room: ${personalRoom}`);
  }

  // STEP 3: Disconnection Lifecycle
  handleDisconnect(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data.userId;
    const userSessions = this.activeSessions.get(userId);

    if (userSessions) {
      // Remove this specific tab's socket.id
      userSessions.delete(client.id);

      // If the Set is empty, the user closed all tabs
      if (userSessions.size === 0) {
        this.activeSessions.delete(userId);
        console.log(`📴 User [${userId}] closed all tabs. No active sessions remaining.`);
      } else {
        console.log(`📉 User [${userId}] closed a tab. Remaining tabs:`, userSessions.size);
      }
    }
  }

  @SubscribeMessage('test')
  handleTestAlert(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { targetUserId: string, alertMessage: string }
  ) {
    this.server.to(`user_${payload.targetUserId}`).emit('alert.new', {
      type: 'SOC_ALERT',
      message: payload.alertMessage,
      timestamp: new Date().toISOString()
    });
  }

  @SubscribeMessage('join_channel')
  handleJoinChannel(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { channelId: string }
  ) {
    if (!payload.channelId) return;

    client.join(payload.channelId);

    client.to(payload.channelId).emit('user_joined', {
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
      this.server.to(payload.channelId).emit('new_message', savedMessage);

    } catch (error) {
      console.error('❌ Failed to save message:', error);
      client.emit('error', { message: 'Message failed to send. Please try again.' });
    }
  }
}