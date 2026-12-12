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
import { INTERNAL_EVENTS } from '../../common/constants/events.constant.js';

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
  ) { }
  // =================== GET FRIENDS & PENDING REQUESTS ===================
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
  // =================== GET PENDING REQUESTS (INBOUND & OUTBOUND) ===================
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
  // =================== SEND Friend Request  ===================
  async sendFriendRequest(senderId: string, receiverId: string, note?: string) {
    if (!senderId || !receiverId) {
      throw new BadRequestException('Sender and receiver IDs are required.');
    }
    if (senderId === receiverId) {
      throw new BadRequestException('You cannot send a friend request to yourself.');
    }

    // 1. Verify target user exists
    const receiver = await this.prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, username: true },
    });
    if (!receiver) {
      throw new NotFoundException('Target operator not found.');
    }

    // 2. Guard against existing friendship or bi-directional pending collision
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
        throw new ConflictException('You are already friends with this operator.');
      }
      if (existing.senderId === senderId) {
        throw new ConflictException('A friend request to this operator is already pending.');
      }
      throw new ConflictException(
        'This operator has already sent you a friend request. Check your incoming requests.',
      );
    }

    // 3. Persist Friendship + Notification atomically so DB id & createdAt exist before WS push
    const trimmedNote = note?.trim();
    const { friendship, savedNotification } = await this.prisma.$transaction(
      async (tx) => {
        const createdFriendship = await tx.friendship.create({
          data: {
            senderId,
            receiverId,
            status: FriendshipStatus.PENDING,
            note: trimmedNote || null,
          },
          include: {
            sender: { select: USER_PUBLIC_SELECT },
            receiver: { select: USER_PUBLIC_SELECT },
          },
        });

        const notification = await tx.notification.create({
          data: {
            userId: receiverId,
            type: NotificationType.FRIEND_REQUEST,
            title: `New Friend Request from ${createdFriendship.sender.username}`,
            message:
              trimmedNote ||
              `${createdFriendship.sender.username} wants to connect with you.`,
            isRead: false,
          },
        });

        return {
          friendship: createdFriendship,
          savedNotification: notification,
        };
      },
    );

    // 4. Push live Bell alert to User B (with DB UUID + sender metadata)
    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
      targetUserId: receiverId,
      notification: {
        ...savedNotification,
        senderId,
        referenceId: friendship.id,
        sender: friendship.sender,
      },
    });

    // 5. Sync /dm Pending tabs for both User A (Outbound) and User B (Inbound)
    this.eventEmitter.emit(INTERNAL_EVENTS.FRIENDSHIP_CHANGED, {
      targetUserIds: [senderId, receiverId],
      action: 'REQUEST_SENT',
      friendshipId: friendship.id,
    });

    return friendship;
  }
  // =================== RESPOND TO FRIEND REQUEST (ACCEPT OR REJECT) ===================
  async respondToFriendRequest(
    senderId: string,
    receiverId: string,
    status: 'ACCEPTED' | 'REJECTED',
  ) {
    if (!senderId || !receiverId || senderId === receiverId) {
      throw new BadRequestException('Invalid sender or receiver ID.');
    }

    const friendship = await this.prisma.friendship.findFirst({
      where: {
        senderId,
        receiverId,
        status: FriendshipStatus.PENDING,
      },
      include: {
        sender: { select: { id: true, username: true, avatarUrl: true } },
        receiver: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    if (!friendship) {
      throw new NotFoundException('Pending friend request not found.');
    }

    // ========================================================
    // BRANCH A: REJECTED
    // ========================================================
    if (status === 'REJECTED') {
      const declinedNotif = await this.prisma.$transaction(async (tx) => {
        await tx.friendship.delete({
          where: { id: friendship.id },
        });

        // Mark receiver's incoming request notification as read
        await tx.notification.updateMany({
          where: {
            userId: receiverId,
            type: NotificationType.FRIEND_REQUEST,
            isRead: false,
            OR: [
              { title: { contains: friendship.sender.username, mode: 'insensitive' } },
              { message: { contains: friendship.sender.username, mode: 'insensitive' } },
            ],
          },
          data: { isRead: true },
        });

        // Notify sender that their request was declined
        return tx.notification.create({
          data: {
            userId: senderId,
            type: NotificationType.FRIEND_REQUEST,
            title: `Friend Request Declined by ${friendship.receiver.username}`,
            message: `${friendship.receiver.username} declined your friend request.`,
            isRead: false,
          },
        });
      });

      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
        targetUserId: senderId,
        notification: {
          ...declinedNotif,
          senderId: receiverId,
          sender: friendship.receiver,
        },
      });

      this.eventEmitter.emit(INTERNAL_EVENTS.FRIENDSHIP_CHANGED, {
        targetUserIds: [senderId, receiverId],
        action: 'REQUEST_REJECTED',
        friendshipId: friendship.id,
      });

      return { status: 'REJECTED' as const };
    }

    // ========================================================
    // BRANCH B: ACCEPTED
    // ========================================================
    const result = await this.prisma.$transaction(async (tx) => {
      const acceptedFriend = await tx.friendship.update({
        where: { id: friendship.id },
        data: { status: FriendshipStatus.ACCEPTED },
      });

      // Reuse existing global DIRECT channel if present, otherwise create one
      let dmChannel = await tx.channel.findFirst({
        where: {
          type: ChannelType.DIRECT,
          workspaceId: null,
          AND: [
            { members: { some: { userId: senderId } } },
            { members: { some: { userId: receiverId } } },
          ],
        },
      });

      if (!dmChannel) {
        dmChannel = await tx.channel.create({
          data: {
            type: ChannelType.DIRECT,
            workspaceId: null,
            members: {
              create: [{ userId: senderId }, { userId: receiverId }],
            },
          },
        });
      }

      // Mark receiver's incoming request notification as read
      await tx.notification.updateMany({
        where: {
          userId: receiverId,
          type: NotificationType.FRIEND_REQUEST,
          isRead: false,
          OR: [
            { title: { contains: friendship.sender.username, mode: 'insensitive' } },
            { message: { contains: friendship.sender.username, mode: 'insensitive' } },
          ],
        },
        data: { isRead: true },
      });

      // Persist acceptance notification for sender
      const acceptedNotif = await tx.notification.create({
        data: {
          userId: senderId,
          type: NotificationType.FRIEND_ACCEPTED,
          title: `Friend Request Accepted by ${friendship.receiver.username}`,
          message: `${friendship.receiver.username} accepted your roster request.`,
          isRead: false,
        },
      });

      return {
        status: 'ACCEPTED' as const,
        friendshipId: acceptedFriend.id,
        channelId: dmChannel.id,
        acceptedNotif,
      };
    });

    // 1. Dynamically bind both users' open tabs into channel_${channelId}
    this.eventEmitter.emit(INTERNAL_EVENTS.CHANNEL_CREATED, {
      channelId: result.channelId,
      memberIds: [senderId, receiverId],
    });

    // 2. Push live bell notification to sender
    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
      targetUserId: senderId,
      notification: {
        ...result.acceptedNotif,
        senderId: receiverId,
        referenceId: receiverId,
        sender: friendship.receiver,
      },
    });

    // 3. Refresh active rosters & pending tabs for both users
    this.eventEmitter.emit(INTERNAL_EVENTS.FRIENDSHIP_CHANGED, {
      targetUserIds: [senderId, receiverId],
      action: 'REQUEST_ACCEPTED',
      friendshipId: result.friendshipId,
      channelId: result.channelId,
    });

    return {
      status: result.status,
      friendshipId: result.friendshipId,
      channelId: result.channelId,
    };
  }
  // =================== CANCEL PENDING REQUEST OR REMOVE ACCEPTED FRIEND ===================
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

    // If still PENDING, only the original sender (User A) can cancel it
    if (
      friendship.status === FriendshipStatus.PENDING &&
      friendship.senderId !== userId
    ) {
      throw new ForbiddenException(
        'Only the sender can cancel a pending request. Use respond to reject it.',
      );
    }

    let deletedChannelId: string | null = null;

    await this.prisma.$transaction(async (tx) => {
      await tx.friendship.delete({
        where: { id: friendshipId },
      });

      // Case A: User A cancels a PENDING request -> delete User B's invite notification
      if (friendship.status === FriendshipStatus.PENDING) {
        await tx.notification.deleteMany({
          where: {
            userId: friendship.receiverId,
            type: NotificationType.FRIEND_REQUEST,
            OR: [
              {
                title: {
                  contains: friendship.sender.username,
                  mode: 'insensitive',
                },
              },
              {
                message: {
                  contains: friendship.sender.username,
                  mode: 'insensitive',
                },
              },
            ],
          },
        });
        return;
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
    });

    // Tell User B's bell UI to remove the invite notification immediately
    if (friendship.status === FriendshipStatus.PENDING) {
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_REMOVED, {
        targetUserId: friendship.receiverId,
        type: NotificationType.FRIEND_REQUEST,
        senderId: friendship.senderId,
        senderUsername: friendship.sender.username,
      });
    }

    // Sync both User A's (Sent) and User B's (Incoming) rosters immediately
    this.eventEmitter.emit(INTERNAL_EVENTS.FRIENDSHIP_REMOVED, {
      targetUserIds: [friendship.senderId, friendship.receiverId],
      friendshipId: friendship.id,
      channelId: deletedChannelId,
      status: friendship.status,
    });

    return {
      success: true,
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