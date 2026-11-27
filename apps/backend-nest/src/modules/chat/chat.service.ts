import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChannelMember, ChannelType, NotificationType } from 'database-nest/generated/client-nestjs/index.js';
import { SendMessageInChannelDto } from './dto/send-message_in_channel.dto.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WS_EVENTS } from '../../common/constants/events.constant.js';

@Injectable()
export class ChatService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly eventEmitter: EventEmitter2
    ) { }

    private async verifyMembershipexists(userId: string, targetUserId: string): Promise<ChannelMember> {
        const [existsChannelMember, existsFriendship] = await this.prisma.$transaction(async (tx) => {
            // Check if a DM channel already exists between the two users
            const channelMember = await this.prisma.channelMember.findFirst({
                where: {
                    userId: userId,
                    channel: {
                        type: ChannelType.DIRECT,
                        members: {
                            some: { userId: targetUserId },
                        },
                    },
                },
            });
            // Check if a friendship exists between the two users
            const friendship = await this.prisma.friendship.findFirst({
                where: {
                    OR: [
                        { senderId: userId, receiverId: targetUserId },
                        { senderId: targetUserId, receiverId: userId },
                    ],
                }
            });

            return [channelMember, friendship];
        });
        if (!existsFriendship || !existsChannelMember) {
            throw new BadRequestException('No existing friendship or channel membership found between the two users.');
        }
        return existsChannelMember;
    }

    // ================= DM CHANNELS =================
    async findDmChannel(userId: string, targetUserId: string) {
        if (!userId || !targetUserId || userId === targetUserId) {
            throw new BadRequestException('Both userId and targetUserId are required.');
        }
        // 1. Verify that the user is a member of the DM channel with the target user
        const channelData = await this.verifyMembershipexists(userId, targetUserId);

        return channelData;
    }

    // ================= GET CHANNEL MESSAGES =================
    async getChannelMessages(channelId: string, userId: string, limit: number) {
        const messages = await this.prisma.message.findMany({
            where: { channelId },
            take: limit,
            orderBy: { createdAt: 'desc' },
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

        return messages
            .map((msg) => ({
                id: msg.id,
                channelId: msg.channelId,
                senderId: msg.senderId,
                content: msg.content,
                createdAt: msg.createdAt,
                sender: {
                    id: msg.sender.id,
                    username: msg.sender.username,
                    avatarUrl: msg.sender.avatarUrl,
                },
            }))
            .reverse();
    }

    // ================= WORKSPACE DM CHANNELS =================
    async findWorkspaceDmChannel(userId: string, targetUserId: string, workspaceId: string) {
        if (!userId || !targetUserId || userId === targetUserId || !workspaceId) {
            throw new BadRequestException('Both userId, targetUserId, and workspaceId are required.');
        }
        const data = await this.verifyMembershipexists(userId, targetUserId);

        return data;
    }

    async sendMessageInChannel(payload: SendMessageInChannelDto, userId: string) {
        // 1. Verify channel membership
        const membership = await this.prisma.channelMember.findFirst({
            where: {
                channelId: payload.channelId,
                userId: userId
            },
            include: {
                channel: true // Include channel details for further checks if needed
            }
        });

        if (!membership) {
            throw new ForbiddenException('You are not an active member of this channel.');
        }

        if (membership.isMuted) {
            throw new ForbiddenException('You are muted in this channel and cannot send messages.');
        }

        // 2. Persist message in PostgreSQL
        const newMessage = await this.prisma.message.create({
            data: {
                channelId: payload.channelId,
                senderId: userId,
                content: payload.content.trim(),
            },
            include: {
                sender: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        // 3. OFFLINE NOTIFICATION LOGIC (Only for Direct Messages)
        // If this is a 1-on-1 DM, we should trigger a notification for the other user
        if (membership.channel.type === ChannelType.DIRECT) {
            // Find the *other* member in this channel
            const otherMember = await this.prisma.channelMember.findFirst({
                where: {
                    channelId: payload.channelId,
                    userId: { not: userId } // Exclude the sender
                }
            });

            if (otherMember) {
                // Emit an internal event. The NotificationsListener will catch this,
                // save it to the DB for offline viewing, and try to push it live 
                // if they happen to be online but in another tab.
                this.eventEmitter.emit(WS_EVENTS.NOTIFICATION_DISPATCH, {
                    targetUserId: otherMember.userId,
                    notification: {
                        type: NotificationType.CHAT_MENTION,
                        title: `New message from ${newMessage.sender.username}`,
                        message: newMessage.content,
                        channelId: payload.channelId
                    }
                });
            }
        }

        // Return the clean data object (No Socket.io logic here!)
        return {
            id: newMessage.id,
            channelId: newMessage.channelId,
            content: newMessage.content,
            createdAt: newMessage.createdAt,
            sender: {
                id: newMessage.sender.id,
                username: newMessage.sender.username,
                avatarUrl: newMessage.sender.avatarUrl,
            },
        };
    }
}
