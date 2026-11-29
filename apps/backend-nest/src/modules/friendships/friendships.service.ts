import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ChannelType,
  FriendshipStatus,
  NotificationType,
} from 'database-nest';
import { PrismaService } from '../../prisma/prisma.service.js';

const USER_PUBLIC_SELECT = {
  id: true,
  bio: true,
  username: true,
  avatarUrl: true,
} as const;

@Injectable()
export class FriendshipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // =========================================================================
  // 1. LIST ACTIVE FRIENDS (ACCEPTED ROSTER)
  // =========================================================================
  async getAcceptedFriends(userId: string) {
    this.assertValidUserId(userId);

    return this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: { select: USER_PUBLIC_SELECT },
        receiver: { select: USER_PUBLIC_SELECT },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  // =========================================================================
  // 2. LIST ALL PENDING REQUESTS (INBOUND + OUTBOUND)
  // =========================================================================
  async getPendingRequests(userId: string) {
    this.assertValidUserId(userId);

    return this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.PENDING,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: { select: USER_PUBLIC_SELECT },
        receiver: { select: USER_PUBLIC_SELECT },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // =========================================================================
  // 3. SEND FRIEND REQUEST (ATOMIC DB WRITE + REAL-TIME EVENTS)
  // =========================================================================
  async sendFriendRequest(
    senderId: string,
    receiverId: string,
    customMessage?: string,
  ) {
    this.assertValidUserId(senderId);

    if (senderId === receiverId) {
      throw new BadRequestException(
        'You cannot send a friend request to yourself.',
      );
    }

    // Verify target user exists
    const receiver = await this.prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiver) {
      throw new NotFoundException('Target user not found.');
    }

    // Bidirectional guard: prevent duplicate or reverse-direction requests
    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      if (existing.status === FriendshipStatus.ACCEPTED) {
        throw new ConflictException('You are already friends with this user.');
      }
      throw new ConflictException(
        'A friend request already exists between these two users.',
      );
    }

    // Atomic transaction: create Friendship + Notification together
    const { friendship, notification } = await this.prisma.$transaction(
      async (tx) => {
        const createdFriendship = await tx.friendship.create({
          data: {
            senderId,
            receiverId,
            status: FriendshipStatus.PENDING,
          },
          include: {
            sender: { select: USER_PUBLIC_SELECT },
            receiver: { select: USER_PUBLIC_SELECT },
          },
        });

        const createdNotification = await tx.notification.create({
          data: {
            userId: receiverId,
            type: NotificationType.FRIEND_REQUEST,
            title: `New Friend Request from ${createdFriendship.sender.username}`,
            message:
              customMessage?.trim() ||
              `${createdFriendship.sender.username} sent you a friend request.`,
            isRead: false,
          },
        });

        return {
          friendship: createdFriendship,
          notification: createdNotification,
        };
      },
    );

    // Emit internal events for ChatGateway (Step 2)
    this.eventEmitter.emit('notification.new', {
      targetUserId: receiverId,
      notification: {
        ...notification,
        senderId: friendship.sender.id,
        sender: friendship.sender,
      },
    });

    this.eventEmitter.emit('friendship.changed', {
      targetUserIds: [senderId, receiverId],
      action: 'REQUEST_SENT',
      friendship,
    });

    return friendship;
  }

  // =========================================================================
  // 4. RESPOND TO FRIEND REQUEST (ACCEPT OR REJECT)
  // =========================================================================
  async respondToFriendRequest(
    receiverId: string,
    senderId: string,
    status: 'ACCEPTED' | 'REJECTED',
  ) {
    this.assertValidUserId(receiverId);

    if (senderId === receiverId) {
      throw new BadRequestException(
        'You cannot respond to your own friend request.',
      );
    }

    // Strictly verify the caller IS the receiver of a PENDING request
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        senderId,
        receiverId,
        status: FriendshipStatus.PENDING,
      },
      include: {
        sender: { select: USER_PUBLIC_SELECT },
        receiver: { select: USER_PUBLIC_SELECT },
      },
    });

    if (!friendship) {
      throw new NotFoundException('Pending friend request not found.');
    }

    // BRANCH A: REJECTED -> Delete friendship row & mark notification as read
    if (status === 'REJECTED') {
      await this.prisma.$transaction(async (tx) => {
        await tx.friendship.delete({
          where: { id: friendship.id },
        });

        await tx.notification.updateMany({
          where: {
            userId: receiverId,
            type: NotificationType.FRIEND_REQUEST,
            isRead: false,
            title: {
              contains: friendship.sender.username,
              mode: 'insensitive',
            },
          },
          data: { isRead: true },
        });
      });

      this.eventEmitter.emit('friendship.changed', {
        targetUserIds: [senderId, receiverId],
        action: 'REQUEST_REJECTED',
        friendshipId: friendship.id,
      });

      return {
        status: 'REJECTED' as const,
        friendshipId: friendship.id,
      };
    }

    // BRANCH B: ACCEPTED -> Update status, provision Global DM Channel, notify sender
    const txResult = await this.prisma.$transaction(async (tx) => {
      const acceptedFriendship = await tx.friendship.update({
        where: { id: friendship.id },
        data: { status: FriendshipStatus.ACCEPTED },
        include: {
          sender: { select: USER_PUBLIC_SELECT },
          receiver: { select: USER_PUBLIC_SELECT },
        },
      });

      // Reuse existing DIRECT channel if one somehow exists, otherwise create it
      let directChannel = await tx.channel.findFirst({
        where: {
          type: ChannelType.DIRECT,
          workspaceId: null,
          AND: [
            { members: { some: { userId: senderId } } },
            { members: { some: { userId: receiverId } } },
          ],
        },
      });

      if (!directChannel) {
        directChannel = await tx.channel.create({
          data: {
            type: ChannelType.DIRECT,
            workspaceId: null,
            members: {
              create: [{ userId: senderId }, { userId: receiverId }],
            },
          },
        });
      }

      // Mark receiver's incoming FRIEND_REQUEST notification as read
      await tx.notification.updateMany({
        where: {
          userId: receiverId,
          type: NotificationType.FRIEND_REQUEST,
          isRead: false,
          title: {
            contains: friendship.sender.username,
            mode: 'insensitive',
          },
        },
        data: { isRead: true },
      });

      // Notify the original sender that their invite was accepted
      const senderAlert = await tx.notification.create({
        data: {
          userId: senderId,
          type: NotificationType.FRIEND_REQUEST,
          title: `${friendship.receiver.username} accepted your friend request`,
          message: `You can now send direct messages to ${friendship.receiver.username}.`,
          isRead: false,
        },
      });

      return {
        friendship: acceptedFriendship,
        channelId: directChannel.id,
        senderAlert,
      };
    });

    // Tell ChatGateway to join both users' active sockets into the new DM room
    this.eventEmitter.emit('channel.created', {
      channelId: txResult.channelId,
      memberIds: [senderId, receiverId],
    });

    // Push live alert to the original sender
    this.eventEmitter.emit('notification.new', {
      targetUserId: senderId,
      notification: {
        ...txResult.senderAlert,
        senderId: receiverId,
        sender: txResult.friendship.receiver,
      },
    });

    // Sync rosters on both clients
    this.eventEmitter.emit('friendship.changed', {
      targetUserIds: [senderId, receiverId],
      action: 'REQUEST_ACCEPTED',
      friendship: txResult.friendship,
      channelId: txResult.channelId,
    });

    return {
      status: 'ACCEPTED' as const,
      friendshipId: txResult.friendship.id,
      channelId: txResult.channelId,
      friendship: txResult.friendship,
    };
  }

  // =========================================================================
  // 5. CANCEL PENDING REQUEST OR REMOVE ACCEPTED FRIEND
  // =========================================================================
  async deleteFriendship(userId: string, friendshipId: string) {
    this.assertValidUserId(userId);

    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
      include: {
        sender: { select: USER_PUBLIC_SELECT },
        receiver: { select: USER_PUBLIC_SELECT },
      },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship or pending request not found.');
    }

    // Security check: caller must be part of this relationship
    if (friendship.senderId !== userId && friendship.receiverId !== userId) {
      throw new ForbiddenException(
        'You are not authorized to modify this connection.',
      );
    }

    // If still PENDING, only the original sender can cancel it
    if (
      friendship.status === FriendshipStatus.PENDING &&
      friendship.senderId !== userId
    ) {
      throw new ForbiddenException(
        'Only the sender can cancel a pending request. Use respond to reject it.',
      );
    }

    let deletedChannelId: string | null = null;

    const deletedNotifications = await this.prisma.$transaction(async (tx) => {
      await tx.friendship.delete({
        where: { id: friendshipId },
      });

      // Case A: Canceling a PENDING request -> delete receiver's unread bell item
      if (friendship.status === FriendshipStatus.PENDING) {
        return tx.notification.deleteMany({
          where: {
            userId: friendship.receiverId,
            type: NotificationType.FRIEND_REQUEST,
            isRead: false,
            title: {
              contains: friendship.sender.username,
              mode: 'insensitive',
            },
          },
        });
      }

      // Case B: Removing an ACCEPTED friend -> delete their shared Global DM channel
      const directChannel = await tx.channel.findFirst({
        where: {
          type: ChannelType.DIRECT,
          workspaceId: null,
          AND: [
            { members: { some: { userId: friendship.senderId } } },
            { members: { some: { userId: friendship.receiverId } } },
          ],
        },
        select: { id: true },
      });

      if (directChannel) {
        deletedChannelId = directChannel.id;
        await tx.channel.delete({
          where: { id: directChannel.id },
        });
      }

      return { count: 0 };
    });

    // If a pending notification was deleted, tell the receiver's UI to remove it live
    if (
      friendship.status === FriendshipStatus.PENDING &&
      deletedNotifications.count > 0
    ) {
      this.eventEmitter.emit('notification.removed', {
        targetUserId: friendship.receiverId,
        type: NotificationType.FRIEND_REQUEST,
        senderId: friendship.senderId,
        senderUsername: friendship.sender.username,
      });
    }

    // Sync both clients' rosters / open DM views
    this.eventEmitter.emit('friendship.removed', {
      targetUserIds: [friendship.senderId, friendship.receiverId],
      friendshipId: friendship.id,
      channelId: deletedChannelId,
      status: friendship.status,
    });

    return {
      friendshipId: friendship.id,
      channelId: deletedChannelId,
      previousStatus: friendship.status,
    };
  }

  private assertValidUserId(userId: string): void {
    if (!userId || typeof userId !== 'string') {
      throw new UnauthorizedException('Invalid authenticated user context.');
    }
  }
}