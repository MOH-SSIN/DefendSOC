import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ChannelType,
  FriendshipStatus,
  NotificationType,
  WorkspaceMemberStatus,
  WorkspaceRole,
} from 'database-nest';
import { INTERNAL_EVENTS } from '../../common/constants/events.constant.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DEFAULT_WORKSPACE_CHANNEL } from './default-channel.js';
import { SendMessageInChannelDto } from './dto/chat.dto.js';

export interface SerializedChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    username: string;
    avatarUrl: string | null;
    role?: WorkspaceRole | null;
  };
}

const workspaceChannelManagers: WorkspaceRole[] = [
  WorkspaceRole.OWNER,
  WorkspaceRole.SOC_ADMIN,
];

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private async requireActiveWorkspaceMember(
    workspaceId: string,
    userId: string,
    forbiddenMessage?: string,
  ) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: { status: true, role: true },
    });
    if (member?.status !== WorkspaceMemberStatus.ACTIVE) {
      // Default case = the caller lost access -> tagged so the frontend can redirect.
      throw new ForbiddenException(
        forbiddenMessage ?? {
          message: 'You must be an active member of this workspace.',
          code: 'WORKSPACE_ACCESS_REVOKED',
        },
      );
    }
    return member;
  }

  async getWorkspaceChannels(workspaceId: string, userId: string) {
    await this.requireActiveWorkspaceMember(workspaceId, userId);
    const [channels, unreadCounts] = await Promise.all([
      this.prisma.channel.findMany({
        where: {
          workspaceId,
          type: ChannelType.PUBLIC,
          isPrivate: false,
          members: { some: { userId, isBanned: false } },
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true },
      }),
      this.getWorkspaceChannelUnreadCounts(workspaceId, userId),
    ]);

    return {
      channels: channels.map((channel) => ({
        ...channel,
        unreadCount: unreadCounts.get(channel.id) ?? 0,
      })),
    };
  }

  private async getWorkspaceChannelUnreadCounts(
    workspaceId: string,
    userId: string,
  ): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<
      Array<{ channelId: string; unreadCount: number }>
    >`
      SELECT cm."channel_id" AS "channelId", COUNT(m."id")::int AS "unreadCount"
      FROM "channel_members" cm
      JOIN "channels" c ON c."id" = cm."channel_id"
      LEFT JOIN "messages" m
        ON m."channel_id" = cm."channel_id"
        AND m."sender_id" <> ${userId}
        AND (
          m."created_at" > cm."last_read_at"
          OR (
            m."created_at" = cm."last_read_at"
            AND (
              cm."last_read_message_id" IS NULL
              OR m."id" > cm."last_read_message_id"
            )
          )
        )
      WHERE cm."user_id" = ${userId}
        AND cm."is_banned" = false
        AND c."workspace_id" = ${workspaceId}
        AND c."type" = 'PUBLIC'
        AND c."is_private" = false
      GROUP BY cm."channel_id"
    `;

    return new Map(rows.map(({ channelId, unreadCount }) => [channelId, unreadCount]));
  }

  async markChannelRead(userId: string, channelId: string, messageId: string) {
    const { channel } = await this.verifyChannelMembership(userId, channelId);
    if (
      !channel.workspaceId ||
      channel.type !== ChannelType.PUBLIC ||
      channel.isPrivate
    ) {
      throw new BadRequestException('Read cursors are only available for public workspace channels.');
    }

    const readThroughMessage = await this.prisma.message.findFirst({
      where: { id: messageId, channelId },
      select: { id: true, createdAt: true },
    });
    if (!readThroughMessage) throw new NotFoundException('Channel message not found.');

    // A delayed request from another tab must never move this member's cursor back.
    await this.prisma.channelMember.updateMany({
      where: {
        channelId,
        userId,
        isBanned: false,
        OR: [
          { lastReadAt: { lt: readThroughMessage.createdAt } },
          {
            lastReadAt: readThroughMessage.createdAt,
            OR: [
              { lastReadMessageId: null },
              { lastReadMessageId: { lt: readThroughMessage.id } },
            ],
          },
        ],
      },
      data: {
        lastReadAt: readThroughMessage.createdAt,
        lastReadMessageId: readThroughMessage.id,
      },
    });

    const unreadCount =
      (await this.getWorkspaceChannelUnreadCounts(channel.workspaceId, userId))
        .get(channelId) ?? 0;
    this.eventEmitter.emit(INTERNAL_EVENTS.CHANNEL_READ, {
      userId,
      workspaceId: channel.workspaceId,
      channelId,
      unreadCount,
    });

    return { success: true, channelId, unreadCount };
  }

  async createWorkspaceChannel(
    workspaceId: string,
    userId: string,
    rawName: string,
  ) {
    const name = rawName.trim().toLowerCase();
    const result = await this.prisma.$transaction(async (tx) => {
      await this.lockWorkspaceChannelName(tx, workspaceId, name);

      const creator = await tx.workspaceMember.findUnique({
        where: { userId_workspaceId: { userId, workspaceId } },
        select: { status: true, role: true, user: { select: { username: true } } },
      });
      if (creator?.status !== WorkspaceMemberStatus.ACTIVE) {
        throw new ForbiddenException('You must be an active workspace member.');
      }
      if (!workspaceChannelManagers.includes(creator.role)) {
        throw new ForbiddenException(
          'Only the workspace owner or a SOC Admin can create channels.',
        );
      }

      const workspace = await tx.workspace.findUnique({
        where: { id: workspaceId },
        select: { name: true },
      });
      if (!workspace) throw new NotFoundException('Workspace not found.');

      const existing = await tx.channel.findFirst({
        where: {
          workspaceId,
          type: ChannelType.PUBLIC,
          isPrivate: false,
          name: { equals: name, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(`The #${name} channel already exists.`);
      }

      const activeMembers = await tx.workspaceMember.findMany({
        where: { workspaceId, status: WorkspaceMemberStatus.ACTIVE },
        select: { userId: true },
      });
      const channel = await tx.channel.create({
        data: {
          workspaceId,
          name,
          type: ChannelType.PUBLIC,
          isPrivate: false,
          members: {
            create: activeMembers.map(({ userId: memberId }) => ({
              userId: memberId,
            })),
          },
        },
        select: { id: true, name: true, workspaceId: true },
      });

      return {
        channel,
        workspaceName: workspace.name,
        memberIds: activeMembers.map(({ userId: memberId }) => memberId),
        recipientIds: activeMembers
          .filter(({ userId: memberId }) => memberId !== userId)
          .map(({ userId: memberId }) => memberId),
        creatorUsername: creator.user.username,
      };
    });

    // Keep the existing channel-created bridge for socket room joins; workspaceId
    // is optional so global DM channel creation keeps its current behavior.
    this.eventEmitter.emit(INTERNAL_EVENTS.CHANNEL_CREATED, {
      workspaceId,
      channelId: result.channel.id,
      memberIds: result.memberIds,
    });

    for (const targetUserId of result.recipientIds) {
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_DISPATCH, {
        targetUserId,
        notification: {
          type: NotificationType.WORKSPACE_CHANNEL_CREATED,
          title: `New channel created: #${result.channel.name}`,
          message: `${result.creatorUsername} created #${result.channel.name} in ${result.workspaceName}.`,
          workspaceId,
          senderId: userId,
          referenceId: result.channel.id,
        },
      });
    }

    return result.channel;
  }

  async deleteWorkspaceChannel(
    workspaceId: string,
    userId: string,
    channelId: string,
  ) {
    await this.requireWorkspaceChannelDeletionPermission(workspaceId, userId);

    const channelScope = {
      id: channelId,
      workspaceId,
      type: ChannelType.PUBLIC,
      isPrivate: false,
    };
    const deleted = await this.prisma.$transaction(async (tx) => {
      const channel = await tx.channel.findFirst({
        where: channelScope,
        select: { name: true },
      });
      if (!channel) throw new NotFoundException('Workspace channel not found.');

      const name = channel.name?.trim().toLowerCase();
      if (name === DEFAULT_WORKSPACE_CHANNEL) {
        throw new ConflictException(
          `The default #${DEFAULT_WORKSPACE_CHANNEL} channel cannot be deleted.`,
        );
      }
      if (name) await this.lockWorkspaceChannelName(tx, workspaceId, name);

      // Recheck the membership in the delete statement in case it changed while waiting.
      const { count } = await tx.channel.deleteMany({
        where: {
          ...channelScope,
          workspace: {
            members: {
              some: {
                userId,
                status: WorkspaceMemberStatus.ACTIVE,
                role: { in: workspaceChannelManagers },
              },
            },
          },
        },
      });
      return count > 0;
    });

    if (!deleted) {
      await this.requireWorkspaceChannelDeletionPermission(workspaceId, userId);
      const remainingChannel = await this.prisma.channel.findFirst({
        where: channelScope,
        select: { id: true },
      });
      if (remainingChannel) {
        throw new ConflictException('Channel access changed. Please try again.');
      }
      throw new NotFoundException('Workspace channel not found.');
    }

    this.eventEmitter.emit(INTERNAL_EVENTS.CHANNEL_DELETED, {
      workspaceId,
      channelId,
    });
  }

  private async requireWorkspaceChannelDeletionPermission(workspaceId: string, userId: string) {
    const member = await this.requireActiveWorkspaceMember(workspaceId, userId);
    if (!workspaceChannelManagers.includes(member.role)) {
      throw new ForbiddenException(
        'Only the workspace owner or a SOC Admin can delete channels.',
      );
    }
  }

  private async lockWorkspaceChannelName(
    tx: Pick<PrismaService, '$queryRaw'>,
    workspaceId: string,
    name: string,
  ) {
    const lockKey = `workspace-channel:${workspaceId}:${name}`;
    // Project PostgreSQL's void result to a type that Prisma can deserialize.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0)) IS NULL AS locked`;
  }

  async getWorkspaceChatMembers(workspaceId: string, userId: string) {
    await this.requireActiveWorkspaceMember(workspaceId, userId);
    const members = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId,
        status: WorkspaceMemberStatus.ACTIVE,
        userId: { not: userId },
      },
      orderBy: { user: { username: 'asc' } },
      select: {
        role: true,
        user: { select: { id: true, username: true, avatarUrl: true, bio: true } },
      },
    });
    return { members: members.map(({ role, user }) => ({ ...user, role })) };
  }

  async getFriendDmPreviews(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      select: { senderId: true, receiverId: true },
    });
    const friendIds = friendships.map(({ senderId, receiverId }) =>
      senderId === userId ? receiverId : senderId,
    );

    if (friendIds.length === 0) return [];

    type FriendDmPreview = {
      friendId: string;
      channelId: string | null;
      lastMessage: {
        senderId: string;
        content: string;
        createdAt: string;
      } | null;
    };
    const previews = new Map<string, FriendDmPreview>();
    for (const friendId of friendIds) {
      previews.set(friendId, {
        friendId,
        channelId: null,
        lastMessage: null,
      });
    }

    const channels = await this.prisma.channel.findMany({
      where: {
        type: ChannelType.DIRECT,
        workspaceId: null,
        AND: [
          { members: { some: { userId } } },
          { members: { some: { userId: { in: friendIds } } } },
        ],
      },
      select: {
        id: true,
        members: {
          where: { userId: { in: friendIds } },
          select: { userId: true },
        },
        messages: {
          take: 1,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: { senderId: true, content: true, createdAt: true },
        },
      },
    });

    for (const channel of channels) {
      const message = channel.messages[0];
      for (const { userId: friendId } of channel.members) {
        const current = previews.get(friendId);
        if (!current) continue;

        const currentTime = current.lastMessage
          ? Date.parse(current.lastMessage.createdAt)
          : -1;
        const messageTime = message ? message.createdAt.getTime() : -1;
        if (current.channelId && messageTime <= currentTime) continue;

        previews.set(friendId, {
          friendId,
          channelId: channel.id,
          lastMessage: message
            ? {
                senderId: message.senderId,
                content: message.content,
                createdAt: message.createdAt.toISOString(),
              }
            : null,
        });
      }
    }

    return [...previews.values()];
  }

  async verifyChannelMembership(userId: string, channelId: string) {
    const membership = await this.prisma.channelMember.findUnique({
      where: {
        channelId_userId: { channelId, userId },
      },
      include: {
        channel: {
          select: {
            id: true,
            type: true,
            workspaceId: true,
            isPrivate: true,
            members: {
              select: { userId: true },
            },
          },
        },
      },
    });

    if (!membership || membership.isBanned) {
      throw new ForbiddenException('Access denied: You are not a member of this channel.');
    }

    const workspaceId = membership.channel.workspaceId;
    const workspaceMember = workspaceId
      ? await this.requireActiveWorkspaceMember(workspaceId, userId)
      : null;

    // For Global 1-on-1 DMs, verify the friendship is still ACCEPTED
    if (
      membership.channel.type === ChannelType.DIRECT &&
      !membership.channel.workspaceId
    ) {
      const peer = membership.channel.members.find((m) => m.userId !== userId);
      if (!peer) {
        throw new ForbiddenException('Invalid direct message participants.');
      }

      const activeFriendship = await this.prisma.friendship.findFirst({
        where: {
          status: FriendshipStatus.ACCEPTED,
          OR: [
            { senderId: userId, receiverId: peer.userId },
            { senderId: peer.userId, receiverId: userId },
          ],
        },
        select: { id: true },
      });

      if (!activeFriendship) {
        throw new ForbiddenException(
          'Direct messaging requires an accepted friendship on your roster.',
        );
      }
    }

    return { ...membership, workspaceRole: workspaceMember?.role };
  }

  /**
   * Resolves or atomically provisions a 1-on-1 DIRECT channel.
   */
  async findOrCreateDmChannel(
    userId: string,
    targetUserId: string,
    workspaceId?: string,
  ) {
    if (userId === targetUserId) {
      throw new BadRequestException('Cannot open a direct message channel with yourself.');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new NotFoundException('Target operator not found.');
    }

    if (workspaceId) {
      const activeSeats = await this.prisma.workspaceMember.findMany({
        where: {
          workspaceId,
          userId: { in: [userId, targetUserId] },
          status: WorkspaceMemberStatus.ACTIVE,
        },
        select: { userId: true },
      });

      if (activeSeats.length < 2) {
        throw new ForbiddenException(
          'Both operators must be active members of this workspace.',
        );
      }
    } else {
      const friendship = await this.prisma.friendship.findFirst({
        where: {
          status: FriendshipStatus.ACCEPTED,
          OR: [
            { senderId: userId, receiverId: targetUserId },
            { senderId: targetUserId, receiverId: userId },
          ],
        },
        select: { id: true },
      });

      if (!friendship) {
        throw new ForbiddenException(
          'You must be accepted friends to open a global direct message.',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (workspaceId) {
        // Both teammates can open the same DM concurrently.
        const pairKey = [workspaceId, ...[userId, targetUserId].sort()].join(':');
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${pairKey}, 0))`;
      }

      const existingChannel = await tx.channel.findFirst({
        where: {
          type: ChannelType.DIRECT,
          workspaceId: workspaceId ?? null,
          AND: [
            { members: { some: { userId } } },
            { members: { some: { userId: targetUserId } } },
          ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, type: true, workspaceId: true, createdAt: true },
      });
      if (existingChannel) return existingChannel;

      return tx.channel.create({
        data: {
          type: ChannelType.DIRECT,
          workspaceId: workspaceId ?? null,
          isPrivate: Boolean(workspaceId),
          members: {
            create: [{ userId }, { userId: targetUserId }],
          },
        },
        select: { id: true, type: true, workspaceId: true, createdAt: true },
      });
    });
  }

  /**
   * Cursor-paginated history query.
   * Returns deterministic chronological messages matching the live WS payload shape.
   */
  async getChannelMessages(
    channelId: string,
    userId: string,
    limit = 30,
    cursor?: string,
  ): Promise<SerializedChatMessage[]> {
    const { channel } = await this.verifyChannelMembership(userId, channelId);

    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const rows = await this.prisma.message.findMany({
      where: { channelId },
      take: safeLimit,
      ...(cursor
        ? {
            cursor: { id: cursor },
            skip: 1,
          }
        : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    const senderRoles = new Map<string, WorkspaceRole>();
    if (channel.workspaceId && rows.length > 0) {
      const members = await this.prisma.workspaceMember.findMany({
        where: {
          workspaceId: channel.workspaceId,
          userId: { in: [...new Set(rows.map(({ senderId }) => senderId))] },
        },
        select: { userId: true, role: true },
      });
      for (const member of members) senderRoles.set(member.userId, member.role);
    }

    return rows
      .map((msg) => ({
        id: msg.id,
        channelId: msg.channelId,
        senderId: msg.senderId,
        content: msg.content,
        createdAt: msg.createdAt.toISOString(),
        sender: {
          id: msg.sender.id,
          username: msg.sender.username,
          avatarUrl: msg.sender.avatarUrl,
          ...(channel.workspaceId ? { role: senderRoles.get(msg.senderId) ?? null } : {}),
        },
      }))
      .reverse();
  }

  /**
   * Persists a live message to PostgreSQL and triggers an offline/background
   * notification event when the target is a 1-on-1 DIRECT channel.
   */
  async sendMessageInChannel(
    payload: SendMessageInChannelDto,
    userId: string,
  ): Promise<{
    channelType: ChannelType;
    workspaceId: string | null;
    recipientId: string | null;
    message: SerializedChatMessage;
  }> {
    const membership = await this.verifyChannelMembership(
      userId,
      payload.channelId,
    );

    if (membership.isMuted) {
      throw new ForbiddenException('You are muted in this channel and cannot send messages.');
    }
    const content = payload.content.trim();
    if (!content) {
      throw new BadRequestException('Write a message before sending.');
    }

    const { type, workspaceId, members } = membership.channel;
    const recipientId = type === ChannelType.DIRECT
      ? members.find((member) => member.userId !== userId)?.userId ?? null
      : null;
    if (workspaceId && type === ChannelType.DIRECT) {
      if (!recipientId) {
        throw new ForbiddenException('This direct message has no recipient.');
      }
      await this.requireActiveWorkspaceMember(
        workspaceId,
        recipientId,
        'This teammate is no longer an active member of the workspace.',
      );
    }

    const saved = await this.prisma.message.create({
      data: {
        channelId: payload.channelId,
        senderId: userId,
        content,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (recipientId) {
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_DISPATCH, {
        targetUserId: recipientId,
        notification: {
          type: NotificationType.CHAT_MENTION,
          title: `Direct message from ${saved.sender.username}`,
          message:
            saved.content.length > 120
              ? `${saved.content.slice(0, 117)}...`
              : saved.content,
          workspaceId,
          senderId: userId,
          referenceId: payload.channelId,
        },
      });
    }

    return {
      channelType: type,
      workspaceId,
      recipientId,
      message: {
        id: saved.id,
        channelId: saved.channelId,
        senderId: saved.senderId,
        content: saved.content,
        createdAt: saved.createdAt.toISOString(),
        sender: {
          id: saved.sender.id,
          username: saved.sender.username,
          avatarUrl: saved.sender.avatarUrl,
          ...(membership.workspaceRole ? { role: membership.workspaceRole } : {}),
        },
      },
    };
  }
}
