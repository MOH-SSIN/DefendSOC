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
import { ForbiddenException, UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { WsAllExceptionsFilter } from '../../common/filters/all-exceptions.filter.js';
import { WsUser } from '../../common/decorators/ws-user.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { ChatChannelDMDto } from './dto/chat-channel-dm.dto.js';
import { FriendshipStatus } from 'database-nest/generated/client-nestjs/index.js';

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
    private readonly eventEmitter: EventEmitter2, // For emitting events to other services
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
    let isNewLogin = false;

    if (!userSessions) {
      userSessions = new Set<string>();
      this.activeSessions.set(userId, userSessions);
      isNewLogin = true;
    }
    userSessions.add(client.id);

    // 2. Join the Personal Notification Room
    const personalRoom = `user_${userId}`;
    client.join(personalRoom);

    if (isNewLogin) {
      await this.broadcastPresence(userId, 'online');
    }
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

  // ================================= BROADCAST PRESENCE ==========================
  private async broadcastPresence(userId: string, status: 'online' | 'offline') {
    try {
      // 1. BROADCAST TO WORKSPACES (Colleagues)
      const memberships = await this.prisma.workspaceMember.findMany({
        where: { userId: userId },
        select: { workspaceId: true }
      });

      for (const membership of memberships) {
        const workspaceRoom = `workspace_${membership.workspaceId}`;
        this.server.to(workspaceRoom).emit('presence.update', {
          userId: userId,
          status: status,
          timestamp: new Date()
        });
      }

      // 2. BROADCAST TO EXTERNAL FRIENDS (Global Roster)
      const friends = await this.prisma.friendship.findMany({
        where: {
          status: FriendshipStatus.ACCEPTED,
          OR: [
            { senderId: userId },
            { receiverId: userId }
          ]
        },
        select: {
          senderId: true,
          receiverId: true
        }
      });

      // Extract the IDs
      const friendIds = friends.map(f => f.senderId === userId ? f.receiverId : f.senderId);

      // Emit the status change directly to each friend's personal room
      for (const friendId of friendIds) {
        const friendPersonalRoom = `user_${friendId}`;
        this.server.to(friendPersonalRoom).emit('presence.update', {
          userId: userId,
          status: status,
          timestamp: new Date()
        });
      }

    } catch (error) {
      console.error(`Failed to broadcast presence for user ${userId}`, error);
    }
  }

  // ===================== ONLINE USERS CHECK ==========================
  @SubscribeMessage('get_online_users')
  async handleGetOnlineUsers(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { userIdsToCheck: string[] } // The frontend sends the IDs of all their friends
  ) {
    // The Gateway checks the RAM map for those exact friend IDs
    const onlineUsers = payload.userIdsToCheck.filter(id => this.activeSessions.has(id));

    return {
      event: 'online_users_list',
      onlineUserIds: onlineUsers // Returns the list of friends currently online
    };
  }

  // =========== HANDLE DISCONNECT USER SESSIONS ===================
  handleDisconnect(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data.userId;
    const userSessions = this.activeSessions.get(userId);

    if (userSessions) {
      userSessions.delete(client.id);
      if (userSessions.size === 0) {
        this.activeSessions.delete(userId);
        this.broadcastPresence(userId, 'offline');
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

  @OnEvent('channel.dynamic_join')
  handleDynamicRoomJoin(payload: { userIds: string[], channelId: string }) {
    const channelRoom = `channel_${payload.channelId}`;

    payload.userIds.forEach(userId => {
      const personalRoom = `user_${userId}`;

      this.server.in(personalRoom).socketsJoin(channelRoom);

      console.log(`🔌 Mid-Session Routing: Dynamically joined online user [${userId}] to [${channelRoom}]`);
    });
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('send_message')
  async handleSendMessage(
    @WsUser('userId') id: string,
    @MessageBody() payload: SendMessageInChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket // Keep client only for emitting errors back
  ) {
    try {
      console.log(`✉️ User [${id}] is sending a message to channel [${payload.channelId}]`);

      const savedMessage = await this.chatService.sendMessageInChannel(payload, id);

      this.server.to(payload.channelId).emit('message.sent', savedMessage);

      return { success: true, message: savedMessage };
    } catch (error: any) {
      client.emit('new.error', {
        status: error.status === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR',
        message: error.message || 'Could not send message. Please verify channel ID.'
      });
      return { success: false, error: error.message };
    }
  }

  
}