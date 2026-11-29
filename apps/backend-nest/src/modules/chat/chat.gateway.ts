import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as wsJwtGuard from '../../common/guards/ws-jwt.guard.js';
import { SendMessageInChannelDto } from './dto/send-message_in_channel.dto.js';
import { ChatService } from './chat.service.js';
import { Logger, UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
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

  private readonly logger = new Logger(ChatGateway.name);

  // Maps userId -> Set of active socket IDs (multi-tab support)
  private activeSessions = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
  ) {}

  afterInit(server: Server) {
    server.use(wsJwtGuard.createWsJwtMiddleware(this.jwtService));
    this.logger.log('🛡️ Chat Gateway initialized and secured.');
  }

  // ================= 1. CONNECTION LIFECYCLE =================
  async handleConnection(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) {
      client.disconnect(true);
      return;
    }

    // 1. Track multi-tab session
    let userSessions = this.activeSessions.get(userId);
    let isNewLogin = false;

    if (!userSessions) {
      userSessions = new Set<string>();
      this.activeSessions.set(userId, userSessions);
      isNewLogin = true;
    }
    userSessions.add(client.id);

    // 2. Join Personal Notification & DM Routing Room
    await client.join(`user_${userId}`);

    // 3. Synchronize Workspace & Channel Rooms from PostgreSQL
    try {
      const [channelMemberships, workspaceMemberships] = await Promise.all([
        this.prisma.channelMember.findMany({
          where: { userId },
          select: { channelId: true },
        }),
        this.prisma.workspaceMember.findMany({
          where: { userId },
          select: { workspaceId: true },
        }),
      ]);

      const roomsToJoin = [
        ...channelMemberships.map((m) => `channel_${m.channelId}`),
        ...workspaceMemberships.map((w) => `workspace_${w.workspaceId}`),
      ];

      if (roomsToJoin.length > 0) {
        await client.join(roomsToJoin);
      }

      // Broadcast online presence AFTER joining workspace rooms
      if (isNewLogin) {
        await this.broadcastPresence(userId, 'online');
      }

      this.logger.log(
        `🔌 Connected: [Socket: ${client.id}] -> [User: ${userId}] (${channelMemberships.length} channels, ${workspaceMemberships.length} workspaces)`,
      );
    } catch (error) {
      this.logger.error(`❌ Failed to sync rooms for user [${userId}]`, error);
    }
  }

  // ================= 2. DISCONNECT LIFECYCLE =================
  async handleDisconnect(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) return;

    const userSessions = this.activeSessions.get(userId);
    if (userSessions) {
      userSessions.delete(client.id);
      if (userSessions.size === 0) {
        this.activeSessions.delete(userId);
        await this.broadcastPresence(userId, 'offline');
        this.logger.log(`📴 User [${userId}] closed all tabs. Offline.`);
      }
    }
  }

  // ================= 3. PRESENCE ENGINE =================
  private async broadcastPresence(userId: string, status: 'online' | 'offline') {
    try {
      const [workspaces, friends] = await Promise.all([
        this.prisma.workspaceMember.findMany({
          where: { userId },
          select: { workspaceId: true },
        }),
        this.prisma.friendship.findMany({
          where: {
            status: FriendshipStatus.ACCEPTED,
            OR: [{ senderId: userId }, { receiverId: userId }],
          },
          select: { senderId: true, receiverId: true },
        }),
      ]);

      const payload = {
        userId,
        status,
        timestamp: new Date(),
      };

      // 1. Broadcast to all shared workspaces
      for (const membership of workspaces) {
        this.server.to(`workspace_${membership.workspaceId}`).emit(WS_EVENTS.PRESENCE_UPDATE, payload);
      }

      // 2. Broadcast to all accepted global friends
      for (const f of friends) {
        const friendId = f.senderId === userId ? f.receiverId : f.senderId;
        this.server.to(`user_${friendId}`).emit(WS_EVENTS.PRESENCE_UPDATE, payload);
      }
    } catch (error) {
      this.logger.error(`Failed to broadcast presence for user [${userId}]`, error);
    }
  }

  @SubscribeMessage(WS_EVENTS.ONLINE_USERS_LIST)
  handleGetOnlineUsers(@MessageBody() payload: { userIdsToCheck?: unknown }) {
    if (!payload || !Array.isArray(payload.userIdsToCheck)) {
      return {
        event: WS_EVENTS.ONLINE_USERS_LIST,
        onlineUserIds: [],
      };
    }

    // Cap lookup list to prevent payload abuse
    const safeIds = payload.userIdsToCheck
      .filter((id): id is string => typeof id === 'string')
      .slice(0, 200);

    const onlineUserIds = safeIds.filter((id) => this.activeSessions.has(id));

    return {
      event: WS_EVENTS.ONLINE_USERS_LIST,
      onlineUserIds,
    };
  }

  // ================= 4. INTERNAL EVENT BRIDGE (@OnEvent) =================
  @OnEvent(WS_EVENTS.NEW_NOTIFICATION)
  handleNotificationDispatch(payload: { targetUserId: string; notification: any }) {
    this.server.to(`user_${payload.targetUserId}`).emit(WS_EVENTS.NEW_NOTIFICATION, payload.notification);
  }

  @OnEvent('notification.removed')
  handleNotificationRemoved(payload: {
    targetUserId: string;
    type: string;
    senderUsername?: string;
    friendshipId?: string;
  }) {
    this.server.to(`user_${payload.targetUserId}`).emit('notification.removed', payload);
  }

  @OnEvent('friendship.changed')
  handleFriendshipChanged(payload: {
    targetUserIds: string[];
    action: string;
    friendship?: any;
    channelId?: string;
  }) {
    for (const targetId of payload.targetUserIds) {
      this.server.to(`user_${targetId}`).emit('friendship.changed', payload);
    }
  }

  @OnEvent('friendship.removed')
  handleFriendshipRemoved(payload: {
    targetUserIds?: string[];
    targetUserId?: string;
    friendshipId: string;
    channelId?: string;
    status: string;
  }) {
    const recipients = payload.targetUserIds ?? (payload.targetUserId ? [payload.targetUserId] : []);

    // Evict all active tabs of both users from the deleted DM room
    if (payload.channelId) {
      const channelRoom = `channel_${payload.channelId}`;
      for (const targetId of recipients) {
        this.server.in(`user_${targetId}`).socketsLeave(channelRoom);
      }
    }

    for (const targetId of recipients) {
      this.server.to(`user_${targetId}`).emit('friendship.removed', payload);
    }
  }

  @OnEvent(WS_EVENTS.CHANNEL_DYNAMIC_JOIN)
  handleDynamicRoomJoin(payload: { userIds: string[]; channelId: string }) {
    const channelRoom = `channel_${payload.channelId}`;
    for (const userId of payload.userIds) {
      this.server.in(`user_${userId}`).socketsJoin(channelRoom);
      this.logger.log(`🔌 Dynamically joined online user [${userId}] to [${channelRoom}]`);
    }
  }

  // ================= 5. REAL-TIME MESSAGING & TYPING =================
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @WsUser('userId') userId: string,
    @MessageBody() payload: SendMessageInChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    try {
      const savedMessage = await this.chatService.sendMessageInChannel(payload, userId);

      const channelRoom = `channel_${payload.channelId}`;
      // Ensure sender's socket is in the room in case of race condition
      if (!client.rooms.has(channelRoom)) {
        await client.join(channelRoom);
      }

      this.server.to(channelRoom).emit(WS_EVENTS.MESSAGE_SENT, savedMessage);
      return { success: true, message: savedMessage };
    } catch (error: any) {
      client.emit(WS_EVENTS.NEW_ERROR, {
        status: error.status === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR',
        message: error.message || 'Could not send message.',
      });
      return { success: false, error: error.message };
    }
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.TYPING_START)
  handleTypingStart(
    @WsUser('userId') userId: string,
    @MessageBody() payload: TypingIndicatorDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    const channelRoom = `channel_${payload.channelId}`;

    // 1337 Defense: Block typing spoofing if the socket is not a member of this room
    if (!client.rooms.has(channelRoom)) {
      return;
    }

    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId,
      isTyping: true,
    });
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.TYPING_STOP)
  handleTypingStop(
    @WsUser('userId') userId: string,
    @MessageBody() payload: TypingIndicatorDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    const channelRoom = `channel_${payload.channelId}`;

    if (!client.rooms.has(channelRoom)) {
      return;
    }

    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId,
      isTyping: false,
    });
  }
}