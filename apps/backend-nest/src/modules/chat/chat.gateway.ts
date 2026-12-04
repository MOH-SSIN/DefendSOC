import {
  UseFilters,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  ChannelType,
  FriendshipStatus,
  WorkspaceMemberStatus,
  WorkspaceRole,
} from 'database-nest';
import { Server } from 'socket.io';
import {
  INTERNAL_EVENTS,
  WS_EVENTS,
} from '../../common/constants/events.constant.js';
import { WsUser } from '../../common/decorators/ws-user.decorator.js';
import { WsAllExceptionsFilter } from '../../common/filters/all-exceptions.filter.js';
import * as wsJwtGuard from '../../common/guards/ws-jwt.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChatService } from './chat.service.js';
import {
  JoinChannelDto,
  SendMessageInChannelDto,
  TypingIndicatorDto,
} from './dto/chat.dto.js';

@UseFilters(new WsAllExceptionsFilter())
@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: true, credentials: true },
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly activeSessions = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
  ) { }

  afterInit(server: Server) {
    server.use(wsJwtGuard.createWsJwtMiddleware(this.jwtService));
  }

  async handleConnection(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) {
      client.disconnect();
      return;
    }

    let sessions = this.activeSessions.get(userId);
    const wasOffline = !sessions || sessions.size === 0;
    if (!sessions) {
      sessions = new Set<string>();
      this.activeSessions.set(userId, sessions);
    }
    sessions.add(client.id);

    try {
      // 1. Personal multi-tab notification & roster room
      await client.join(`user_${userId}`);

      // 2. Join workspace & authorized channel rooms in parallel
      const [workspaceMemberships, channelMemberships] = await Promise.all([
        this.prisma.workspaceMember.findMany({
          where: { userId, status: 'ACTIVE' },
          select: { workspaceId: true },
        }),
        this.prisma.channelMember.findMany({
          where: {
            userId,
            OR: [
              { channel: { workspaceId: null } },
              {
                channel: {
                  workspace: {
                    members: {
                      some: { userId, status: 'ACTIVE' },
                    },
                  },
                },
              },
            ],
          },
          select: { channelId: true },
        }),
      ]);

      await Promise.all([
        ...workspaceMemberships.map((m) =>
          client.join(`workspace_${m.workspaceId}`),
        ),
        ...channelMemberships.map((m) =>
          client.join(`channel_${m.channelId}`),
        ),
      ]);

      if (wasOffline) {
        await this.broadcastPresence(userId, 'ONLINE');
      }
    } catch (error) {
      console.error(`Failed to initialize socket rooms for user ${userId}:`, error);
    }
  }

  async handleDisconnect(client: wsJwtGuard.AuthenticatedSocket) {
    const userId = client.data?.userId;
    if (!userId) return;

    const sessions = this.activeSessions.get(userId);
    if (sessions) {
      sessions.delete(client.id);
      if (sessions.size === 0) {
        this.activeSessions.delete(userId);
        await this.broadcastPresence(userId, 'OFFLINE');
      }
    }
  }

  private async broadcastPresence(
    userId: string,
    status: 'ONLINE' | 'OFFLINE',
  ): Promise<void> {
    try {
      const [memberships, friendships] = await Promise.all([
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

      const payload = { userId, status, timestamp: new Date().toISOString() };

      for (const membership of memberships) {
        this.server
          .to(`workspace_${membership.workspaceId}`)
          .emit(WS_EVENTS.PRESENCE_UPDATE, payload);
      }

      for (const friendship of friendships) {
        const friendId =
          friendship.senderId === userId
            ? friendship.receiverId
            : friendship.senderId;
        this.server
          .to(`user_${friendId}`)
          .emit(WS_EVENTS.PRESENCE_UPDATE, payload);
      }
    } catch (error) {
      console.error(`Failed to broadcast presence for user ${userId}:`, error);
    }
  }

  // =========================================================================
  // Internal EventEmitter2 -> Socket.IO Room Bridges
  // =========================================================================

  @OnEvent(INTERNAL_EVENTS.NOTIFICATION_CREATED)
  handleNotificationCreated(payload: {
    targetUserId: string;
    notification: Record<string, unknown>;
  }) {
    this.server
      .to(`user_${payload.targetUserId}`)
      .emit(WS_EVENTS.NOTIFICATION_NEW, payload.notification);

    const { type, title, referenceId, senderId } = payload.notification;
    if (
      type === 'WORKSPACE_INVITE_RESPONSE' &&
      title === 'Invitation accepted' &&
      typeof referenceId === 'string' &&
      typeof senderId === 'string'
    ) {
      const userRoom = `user_${senderId}`;
      const workspaceRoom = `workspace_${referenceId}`;

      this.server.in(userRoom).socketsJoin(workspaceRoom);
      this.server
        .to(workspaceRoom)
        .to(userRoom)
        .emit(WS_EVENTS.WORKSPACE_MEMBER_UPDATED, {
          workspaceId: referenceId,
          targetUserId: senderId,
          action: 'created',
        });
    }
  }

  @OnEvent(INTERNAL_EVENTS.WORKSPACE_MEMBER_CHANGED)
  async handleWorkspaceMemberChanged(payload: {
    workspaceId: string;
    targetUserId: string;
    action: 'updated' | 'removed';
    member?: { status?: string };
  }) {
    const userRoom = `user_${payload.targetUserId}`;
    const workspaceRoom = `workspace_${payload.workspaceId}`;
    const accessRevoked =
      payload.action === 'removed' || payload.member?.status === 'DISABLED';
    const channelMemberships = await this.prisma.channelMember.findMany({
      where: {
        userId: payload.targetUserId,
        channel: { workspaceId: payload.workspaceId },
      },
      select: { channelId: true },
    });
    const rooms = [
      workspaceRoom,
      ...channelMemberships.map(({ channelId }) => `channel_${channelId}`),
    ];

    if (accessRevoked) {
      for (const room of rooms) {
        this.server.in(userRoom).socketsLeave(room);
      }
    } else if (payload.member?.status === 'ACTIVE') {
      for (const room of rooms) {
        this.server.in(userRoom).socketsJoin(room);
      }
    }

    this.server
      .to(workspaceRoom)
      .to(userRoom)
      .emit(WS_EVENTS.WORKSPACE_MEMBER_UPDATED, payload);
  }

  @OnEvent(INTERNAL_EVENTS.WORKSPACE_INVITATION_CHANGED)
  async handleWorkspaceInvitationChanged(payload: {
    workspaceId: string;
    action: 'created' | 'cancelled' | 'accepted' | 'rejected';
  }) {
    const authorizedMembers = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId: payload.workspaceId,
        status: WorkspaceMemberStatus.ACTIVE,
        role: { in: [WorkspaceRole.OWNER, WorkspaceRole.SOC_ADMIN] },
      },
      select: { userId: true },
    });

    for (const { userId } of authorizedMembers) {
      this.server
        .to(`user_${userId}`)
        .emit(WS_EVENTS.WORKSPACE_INVITATION_UPDATED, payload);
    }
  }

  @OnEvent(INTERNAL_EVENTS.FRIENDSHIP_CHANGED)
  handleFriendshipChanged(payload: {
    targetUserIds: string[];
    action: string;
    friendshipId: string;
    channelId?: string;
  }) {
    for (const userId of payload.targetUserIds) {
      this.server
        .to(`user_${userId}`)
        .emit(WS_EVENTS.FRIENDSHIP_CHANGED, payload);
    }
  }

  @OnEvent(INTERNAL_EVENTS.NOTIFICATION_REMOVED)
  handleNotificationRemoved(payload: {
    targetUserId: string;
    type: string;
    senderId?: string;
    senderUsername?: string;
    referenceId?: string;
  }) {
    this.server
      .to(`user_${payload.targetUserId}`)
      .emit(WS_EVENTS.NOTIFICATION_REMOVED, payload);
  }

  @OnEvent(INTERNAL_EVENTS.FRIENDSHIP_REMOVED)
  handleFriendshipRemoved(payload: {
    targetUserIds: string[];
    friendshipId: string;
    channelId?: string | null;
    status: string;
  }) {
    for (const userId of payload.targetUserIds) {
      if (payload.channelId) {
        this.server
          .in(`user_${userId}`)
          .socketsLeave(`channel_${payload.channelId}`);
      }
      this.server
        .to(`user_${userId}`)
        .emit(WS_EVENTS.FRIENDSHIP_REMOVED, payload);
    }
  }

  @OnEvent(INTERNAL_EVENTS.CHANNEL_CREATED)
  handleChannelCreated(payload: { channelId: string; memberIds: string[] }) {
    const channelRoom = `channel_${payload.channelId}`;
    for (const memberId of payload.memberIds) {
      this.server.in(`user_${memberId}`).socketsJoin(channelRoom);
    }
  }

  // =========================================================================
  // Client -> Server WebSocket Handlers
  // =========================================================================
  @SubscribeMessage(WS_EVENTS.CHECK_ONLINE_USERS)
  handleCheckOnlineUsers(
    @MessageBody() payload: { userIdsToCheck?: string[]; userIds?: string[] },
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    const rawIds = Array.isArray(payload?.userIdsToCheck)
      ? payload.userIdsToCheck
      : Array.isArray(payload?.userIds)
        ? payload.userIds
        : [];

    const onlineUserIds = rawIds.filter(
      (id) => (this.activeSessions.get(id)?.size ?? 0) > 0,
    );

    client.emit(WS_EVENTS.ONLINE_USERS_LIST, {
      onlineUserIds,
      onlineIds: onlineUserIds,
    });
  }

  // ==================== ROOM SUBSCRIPTIONS ====================
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.JOIN_DM)
  async handleJoinDm(
    @WsUser('userId') userId: string,
    @MessageBody() payload: JoinChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    await this.chatService.verifyChannelMembership(userId, payload.channelId);
    const room = `channel_${payload.channelId}`;
    await client.join(room);
    return { success: true, channelId: payload.channelId };
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.JOIN_CHANNEL)
  async handleJoinChannel(
    @WsUser('userId') userId: string,
    @MessageBody() payload: JoinChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    await this.chatService.verifyChannelMembership(userId, payload.channelId);
    const room = `channel_${payload.channelId}`;
    await client.join(room);
    return { success: true, channelId: payload.channelId };
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.LEAVE_CHANNEL)
  async handleLeaveChannel(
    @MessageBody() payload: JoinChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    await client.leave(`channel_${payload.channelId}`);
    return { success: true, channelId: payload.channelId };
  }

  // ==================== REAL-TIME MESSAGING ====================
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @WsUser('userId') userId: string,
    @MessageBody() payload: SendMessageInChannelDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    try {
      const { channelType, recipientId, message } =
        await this.chatService.sendMessageInChannel(payload, userId);

      const channelRoom = `channel_${payload.channelId}`;

      // Ensure sender's active tab is in the room before broadcasting
      if (!client.rooms.has(channelRoom)) {
        await client.join(channelRoom);
      }

      // Broadcast message to all active tabs viewing this channel
      this.server.to(channelRoom).emit(WS_EVENTS.NEW_MESSAGE, message);
      this.server.to(channelRoom).emit(WS_EVENTS.MESSAGE_SENT, message);

      // Push lightweight DM ping to recipient's personal room for global unread badges
      if (channelType === ChannelType.DIRECT && recipientId) {
        this.server.to(`user_${recipientId}`).emit(WS_EVENTS.DM_INCOMING, {
          channelId: payload.channelId,
          senderId: userId,
          message,
        });
      }

      return { success: true, message };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to transmit message.';
      client.emit(WS_EVENTS.ERROR, {
        status: 'FORBIDDEN',
        message,
      });
      return { success: false, error: message };
    }
  }

  // ==================== REAL-TIME MESSAGING & TYPING ====================
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage(WS_EVENTS.TYPING_START)
  handleTypingStart(
    @WsUser('userId') userId: string,
    @MessageBody() payload: TypingIndicatorDto,
    @ConnectedSocket() client: wsJwtGuard.AuthenticatedSocket,
  ) {
    const channelRoom = `channel_${payload.channelId}`;
    if (!client.rooms.has(channelRoom)) return;

    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId,
      isTyping: payload.isTyping ?? true,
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
    if (!client.rooms.has(channelRoom)) return;

    client.to(channelRoom).emit(WS_EVENTS.TYPING_INDICATOR, {
      channelId: payload.channelId,
      userId,
      isTyping: false,
    });
  }
}
