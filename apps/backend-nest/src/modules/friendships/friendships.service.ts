import { Injectable, BadRequestException, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { ChannelType, FriendshipStatus, NotificationType } from 'database-nest';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WS_EVENTS } from '../../common/constants/events.constant.js';

@Injectable()
export class FriendshipsService {
    constructor(
        private readonly prisma: PrismaService,
        // private readonly chatGateway: ChatGateway,
        private readonly eventEmitter: EventEmitter2,
    ) { }

    // ================ HELPER METHODS =================
    // 1. Verify that both users exist in the database
    private async verifyUsersExist(senderId: string, receiverId: string): Promise<void> {
        const [sender, receiver] = await Promise.all([
            this.prisma.user.findUnique({ where: { id: senderId }, select: { id: true } }),
            this.prisma.user.findUnique({ where: { id: receiverId }, select: { id: true } }),
        ]);

        if (!sender || !receiver) {
            throw new BadRequestException('One or both users were not found.');
        }
    }
    // 2. verify that there is no existing friendship or pending request between the two users
    private async verifyFriendshipExist(senderId: string, receiverId: string): Promise<void> {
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
            throw new ConflictException('This operator has already sent you a request. Accept their pending invitation instead.');
        }
    }

    // ================ SEND FRIENDSHIP REQUESTS =================
    async sendFriendRequest(senderId: string, targetId: string, message?: string) {
        // 1. Sanity Check
        if (!senderId || !targetId || senderId === targetId) {
            throw new BadRequestException('Both senderId and targetId are required, and they must be different.');
        }
        await this.verifyUsersExist(senderId, targetId);
        await this.verifyFriendshipExist(senderId, targetId);

        const friendship = await this.prisma.friendship.create({
            data: {
                senderId,
                receiverId: targetId,
                status: FriendshipStatus.PENDING,
                message: message || null,
            },
            include: {
                sender: { select: { id: true, username: true, avatarUrl: true } },
            },
        });

        await this.eventEmitter.emitAsync(WS_EVENTS.NOTIFICATION_DISPATCH, {
            targetUserId: targetId,
            notification: {
                senderId: senderId,
                type: NotificationType.FRIEND_REQUEST,
                title: `New Friend Request from ${friendship.sender.username}`,
                message: message || `${friendship.sender.username} wants to add you as a friend.`,
            },
        });

        console.log(`💾 Friendship request saved in DB: ${friendship.id}`);
        return friendship;
    }

    // // ================ SEND FRIENDSHIP RESPONSES =================
    async respondToFriendRequest(senderId: string, receiverId: string, status: 'ACCEPTED' | 'REJECTED') {
        if (senderId === receiverId || !['ACCEPTED', 'REJECTED'].includes(status)) {
            throw new BadRequestException('Invalid parameters. senderId and receiverId must be different.');
        }
        const verifiedSender = await this.prisma.user.findUnique({ where: { id: senderId }, select: { id: true } });
        const verifiedReceiver = await this.prisma.user.findUnique({ where: { id: receiverId }, select: { id: true } });
        if (!verifiedReceiver || !verifiedSender) {
            throw new BadRequestException('One or both users were not found.');
        }
        const friendship = await this.prisma.friendship.findUnique({
            where: {
                senderId_receiverId: { senderId, receiverId },
                status: FriendshipStatus.PENDING
            },
            include: {
                sender: { select: { id: true, username: true } }
            }
        });
        if (!friendship) {
            throw new BadRequestException('No pending friend request found.');
        }
        // 2. Handle REJECTED (Hard Delete)
        if (status === 'REJECTED') {
            await this.prisma.friendship.delete({
                where: {
                    senderId_receiverId: { senderId, receiverId }
                }
            });

            this.eventEmitter.emit(WS_EVENTS.NOTIFICATION_DISPATCH, {
                targetUserId: senderId,
                notification: {
                    type: NotificationType.FRIEND_REJECTED,
                    title: 'Friend Request Rejected',
                    message: `Your request was rejected.`,
                }
            });
            console.log(`🗑️ Friend request from ${senderId} was REJECTED and deleted.`);
            return { message: "Friend request rejected." };
        }

        // 4. Handle ACCEPTED (Update Status & Create Channel)
        if (status === 'ACCEPTED') {
            // 1. Update the friend status
            const [acceptedFriendship, newChannel] = await this.prisma.$transaction(async (tx) => {
                // Step B1: Update Friendship Status
                const acceptedFriendship = await tx.friendship.update({
                    where: { senderId_receiverId: { senderId, receiverId } },
                    data: { status: FriendshipStatus.ACCEPTED }
                });

                // Step B2: Create the Private Global DM Channel
                const dmChannel = await tx.channel.create({
                    data: {
                        type: ChannelType.DIRECT,
                        workspaceId: null, // Global DM
                        members: {
                            create: [
                                { userId: senderId },
                                { userId: receiverId }
                            ]
                        }
                    }
                });
                return [acceptedFriendship, dmChannel];
            });

            // Step B3: Fire internal event so the WebSocket can notify the sender immediately!
            this.eventEmitter.emit(WS_EVENTS.NOTIFICATION_DISPATCH, {
                targetUserId: senderId,
                notification: {
                    type: NotificationType.FRIEND_ACCEPTED,
                    title: 'Friend Request Accepted',
                    message: `Your request was accepted. You can now chat!`,
                    channelId: newChannel.id,
                }
            });

            // 2. NEW: Force BOTH online users into the new socket room instantly
            this.eventEmitter.emit(WS_EVENTS.CHANNEL_DYNAMIC_JOIN, {
                userIds: [senderId, receiverId],
                channelId: newChannel.id
            });

            return {
                action: NotificationType.FRIEND_ACCEPTED,
                message: 'Friend request accepted successfully!',
                friendshipId: acceptedFriendship.id,
                channelId: newChannel.id
            };
        }
    }

    // ================ FETCH ALL FRIENDSHIPS with a specific status =================
    async getFriendshipsByStatus(userId: string, status: 'ACCEPTED' | 'PENDING' | 'REJECTED') {
        const friendships = await this.prisma.friendship.findMany({
            where: {
                OR: [
                    { senderId: userId },
                    { receiverId: userId }
                ],
                status: status
            },
            include: {
                sender: { select: { id: true, username: true, avatarUrl: true } },
                receiver: { select: { id: true, username: true, avatarUrl: true } },
            }
        });

        return friendships;
    }
    // ================ FETCH ALL FRIENDSHIPS =================
    async getAllFriendships(userId: string) {
        const friendships = await this.prisma.friendship.findMany({
            where: {
                OR: [
                    { senderId: userId },
                    { receiverId: userId }
                ],
            },
            include: {
                sender: { select: { id: true, username: true, avatarUrl: true } },
                receiver: { select: { id: true, username: true, avatarUrl: true } },
            }
        });

        return friendships;
    }

    // ================ DELETE FRIENDSHIP =================
    async deleteFriendship(userId: string, friendshipId: string) {
        // 1. Locate the friendship and include sender username to match the notification
        const friendship = await this.prisma.friendship.findUnique({
            where: { id: friendshipId },
            include: {
                sender: { select: { id: true, username: true } },
            },
        });

        if (!friendship) {
            throw new NotFoundException('Friendship or pending request not found.');
        }

        // 2. Security check: only the sender or receiver can cancel/remove it
        if (friendship.senderId !== userId && friendship.receiverId !== userId) {
            throw new ForbiddenException(
                'You are not authorized to cancel or remove this connection.',
            );
        }

        // 3. Atomic Transaction: delete the Friendship AND the receiver's unread notification
        const deletedNotifications = await this.prisma.$transaction(async (tx) => {
            await tx.friendship.delete({
                where: { id: friendshipId },
            });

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

            return { count: 0 };
        });

        // 4. Notify the receiver's open tabs so their bell badge updates live
        if (
            friendship.status === FriendshipStatus.PENDING &&
            deletedNotifications.count > 0
        ) {
            this.eventEmitter.emit('notification.removed', {
                targetUserId: friendship.receiverId,
                type: NotificationType.FRIEND_REQUEST,
                senderUsername: friendship.sender.username,
            });
        }

        return {
            success: true,
            message: 'Friend request and associated notification removed.',
        };
    }



}



