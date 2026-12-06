import {
  BadRequestException,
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
    const channels = await this.prisma.channel.findMany({
      where: {
        workspaceId,
        type: ChannelType.PUBLIC,
        isPrivate: false,
        members: { some: { userId, isBanned: false } },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true },
    });
    return { channels };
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
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });
    return { members: members.map(({ role, user }) => ({ ...user, role })) };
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
