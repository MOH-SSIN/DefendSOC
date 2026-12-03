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
  };
}

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Defense-in-depth membership & relationship verification.
   * Ensures caller belongs to the channel, is not muted, and still holds
   * an ACCEPTED friendship (for global DMs) or ACTIVE workspace seat.
   */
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

    if (!membership) {
      throw new ForbiddenException('Access denied: You are not a member of this channel.');
    }

    if ((membership as { isMuted?: boolean }).isMuted) {
      throw new ForbiddenException('You are muted in this channel and cannot send messages.');
    }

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

    return membership;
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

    const existingChannel = await this.prisma.channel.findFirst({
      where: {
        type: ChannelType.DIRECT,
        workspaceId: workspaceId ?? null,
        AND: [
          { members: { some: { userId } } },
          { members: { some: { userId: targetUserId } } },
        ],
      },
      select: { id: true, type: true, workspaceId: true, createdAt: true },
    });

    if (existingChannel) {
      return existingChannel;
    }

    return this.prisma.$transaction(async (tx) => {
      return tx.channel.create({
        data: {
          type: ChannelType.DIRECT,
          workspaceId: workspaceId ?? null,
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
    await this.verifyChannelMembership(userId, channelId);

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
    recipientId: string | null;
    message: SerializedChatMessage;
  }> {
    const membership = await this.verifyChannelMembership(
      userId,
      payload.channelId,
    );

    const saved = await this.prisma.message.create({
      data: {
        channelId: payload.channelId,
        senderId: userId,
        content: payload.content.trim(),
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

    let recipientId: string | null = null;

    if (membership.channel.type === ChannelType.DIRECT) {
      const peer = membership.channel.members.find((m) => m.userId !== userId);
      if (peer) {
        recipientId = peer.userId;

        this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_DISPATCH, {
          targetUserId: recipientId,
          notification: {
            type: NotificationType.CHAT_MENTION,
            title: `Direct message from ${saved.sender.username}`,
            message:
              saved.content.length > 120
                ? `${saved.content.slice(0, 117)}...`
                : saved.content,
            senderId: userId,
            referenceId: payload.channelId,
            link: '/friends-dms',
          },
        });
      }
    }

    return {
      channelType: membership.channel.type,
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
        },
      },
    };
  }
}