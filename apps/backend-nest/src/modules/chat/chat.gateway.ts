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
import { OnEvent } from '@nestjs/event-emitter';
import { FriendshipStatus } from 'database-nest/generated/client-nestjs/index.js';
import { WS_EVENTS } from '../../common/constants/events.constant.js';
import { TypingIndicatorDto } from './dto/typing-indicator.dto.js';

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
    // 3. THE DATABASE QUERY: Synchronize Rooms
    try {
      // Query PostgreSQL to find every channel this user has access to
      const memberships = await this.prisma.channelMember.findMany({
        where: { userId: userId },
        select: { channelId: true },
      });

      // Loop through the database results and join the Socket.io rooms
      for (const membership of memberships) {
        const channelRoom = `channel_${membership.channelId}`;
        client.join(channelRoom);
        console.log(`📂 User [${userId}] auto-joined room [${channelRoom}]`);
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
        this.server.to(workspaceRoom).emit(WS_EVENTS.PRESENCE_UPDATE, {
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
        this.server.to(friendPersonalRoom).emit(WS_EVENTS.PRESENCE_UPDATE, {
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
  @SubscribeMessage(WS_EVENTS.ONLINE_USERS_LIST)
  async handleGetOnlineUsers(
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
    @MessageBody() payload: { userIdsToCheck: string[] }
  ) {
    // The Gateway checks the RAM map for those exact friend IDs
    const onlineUsers = payload.userIdsToCheck.filter(id => this.activeSessions.has(id));

    return {
      event: WS_EVENTS.ONLINE_USERS_LIST,
      onlineUserIds: onlineUsers // Returns the list of friends currently online
    };
  }

  // =========== HANDLE DISCONNECT USER SESSIONS =======================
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

  // Broadcast the persisted notification so online clients receive its database ID.
  @OnEvent(WS_EVENTS.NEW_NOTIFICATION)
  handleNotificationDispatch(payload: { targetUserId: string; notification: any }) {
    const personalRoom = `user_${payload.targetUserId}`;
    console.log(`📡 Emitting notification to room: [${personalRoom}]`);
    this.server.to(personalRoom).emit(WS_EVENTS.NEW_NOTIFICATION, payload.notification);
  }

  @OnEvent('notification.removed')
  handleNotificationRemoved(payload: {
    targetUserId: string;
    type: string;
    senderUsername: string;
  }) {
    this.server
      .to(`user_${payload.targetUserId}`)
      .emit('notification.removed', payload);
  }

  @OnEvent('friendship.removed')
  handleFriendshipRemoved(payload: {
    targetUserId: string;
    friendshipId: string;
    status: string;
  }) {
    this.server
      .to(`user_${payload.targetUserId}`)
      .emit('friendship.removed', payload);
  }

  @OnEvent(WS_EVENTS.CHANNEL_DYNAMIC_JOIN)
  handleDynamicRoomJoin(payload: { userIds: string[], channelId: string }) {
    const channelRoom = `channel_${payload.channelId}`;

    payload.userIds.forEach(userId => {
      const personalRoom = `user_${userId}`;
      this.server.in(personalRoom).socketsJoin(channelRoom);
      console.log(`🔌 Mid-Session Routing: Dynamically joined online user [${userId}] to [${channelRoom}]`);
    });
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @WsUser('userId') id: string,
    @MessageBody() payload: SendMessageInChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket // Keep client only for emitting errors back
  ) {
    try {
      const savedMessage = await this.chatService.sendMessageInChannel(payload, id);

      // ✅ FIX 2: Broadcast to the prefixed channel room
      const channelRoom = `channel_${payload.channelId}`;
      this.server.to(channelRoom).emit(WS_EVENTS.MESSAGE_SENT, savedMessage);

      return { success: true, message: savedMessage };
    } catch (error: any) {
      client.emit(WS_EVENTS.NEW_ERROR, {
        status: error.status === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR',
        message: error.message || 'Could not send message.'
      });
      return { success: false, error: error.message };
    }
  }

  // ✅ NEW FEATURE: Real-time Typing Indicators START
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.TYPING_START)
  handleTypingStart(
    @WsUser('userId') userId: string,
    @MessageBody() payload: TypingIndicatorDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket
  ) {
    const channelRoom = `channel_${payload.channelId}`;

    // Notice we use `client.to()` instead of `this.server.to()`. 
    // This sends the event to everyone in the room EXCEPT the person typing.
    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId: userId,
      isTyping: payload.isTyping
    });
  }

  // ✅ NEW FEATURE: Real-time Typing Indicators STOP
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.TYPING_STOP)
  handleTypingStop(
    @WsUser('userId') userId: string,
    @MessageBody() payload: TypingIndicatorDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket
  ) {
    const channelRoom = `channel_${payload.channelId}`;

    // Notice we use `client.to()` instead of `this.server.to()`. 
    // This sends the event to everyone in the room EXCEPT the person typing.
    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId: userId,
      isTyping: payload.isTyping
    });
  }
}
