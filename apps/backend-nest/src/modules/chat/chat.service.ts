import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
    ChannelMember,
    ChannelType,
    FriendshipStatus,
    NotificationType,
} from 'database-nest/generated/client-nestjs/index.js';
import { SendMessageInChannelDto } from './dto/send-message_in_channel.dto.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WS_EVENTS } from '../../common/constants/events.constant.js';

@Injectable()
export class ChatService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    // ================= GLOBAL DM CHANNEL (OUTSIDE WORKSPACE) =================
    async findDmChannel(userId: string, targetUserId: string): Promise<ChannelMember> {
        if (!userId || !targetUserId || userId === targetUserId) {
            throw new BadRequestException('Valid userId and targetUserId are required.');
        }

        const [channelMember, friendship] = await this.prisma.$transaction([
            this.prisma.channelMember.findFirst({
                where: {
                    userId,
                    channel: {
                        type: ChannelType.DIRECT,
                        workspaceId: null, // Strictly Global DM
                        members: { some: { userId: targetUserId } },
                    },
                },
            }),
            this.prisma.friendship.findFirst({
                where: {
                    status: FriendshipStatus.ACCEPTED,
                    OR: [
                        { senderId: userId, receiverId: targetUserId },
                        { senderId: targetUserId, receiverId: userId },
                    ],
                },
            }),
        ]);

        if (!friendship || !channelMember) {
            throw new ForbiddenException('Accepted friendship and DM channel membership required.');
        }

        return channelMember;
    }

    // ================= WORKSPACE DM CHANNEL (INSIDE WORKSPACE) =================
    async findOrCreateWorkspaceDmChannel(userId: string, targetUserId: string, workspaceId: string) {
        if (!userId || !targetUserId || userId === targetUserId || !workspaceId) {
            throw new BadRequestException('userId, targetUserId, and workspaceId are required.');
        }

        // 1. Verify BOTH users belong to the workspace
        const membersCount = await this.prisma.workspaceMember.count({
            where: {
                workspaceId,
                userId: { in: [userId, targetUserId] },
            },
        });

        if (membersCount < 2) {
            throw new ForbiddenException('Both operators must be active members of this workspace.');
        }

        // 2. Find existing Workspace DM channel
        const existingChannel = await this.prisma.channel.findFirst({
            where: {
                type: ChannelType.DIRECT,
                workspaceId,
                AND: [
                    { members: { some: { userId } } },
                    { members: { some: { userId: targetUserId } } },
                ],
            },
        });

        if (existingChannel) {
            return existingChannel;
        }

        // 3. Provision Workspace DM channel if first time messaging
        const newChannel = await this.prisma.channel.create({
            data: {
                type: ChannelType.DIRECT,
                workspaceId,
                members: {
                    create: [{ userId }, { userId: targetUserId }],
                },
            },
        });

        this.eventEmitter.emit('channel.created', {
            channelId: newChannel.id,
            memberIds: [userId, targetUserId],
        });

        return newChannel;
    }

    // ================= GET CHANNEL MESSAGES (SECURED + PAGINATED) =================
    async getChannelMessages(channelId: string, userId: string, limit = 30, cursor?: string) {
        // 1. Verify requester is a member of this channel
        const membership = await this.prisma.channelMember.findFirst({
            where: { channelId, userId },
        });

        if (!membership) {
            throw new ForbiddenException('You do not have access to this channel history.');
        }

        // 2. Fetch newest messages first, then reverse for chronological UI rendering
        const messages = await this.prisma.message.findMany({
            where: { channelId },
            take: limit,
            ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
            orderBy: { createdAt: 'desc' },
            include: {
                sender: {
                    select: { id: true, username: true, avatarUrl: true },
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

    // ================= SEND & PERSIST MESSAGE =================
    async sendMessageInChannel(payload: SendMessageInChannelDto, userId: string) {
        const membership = await this.prisma.channelMember.findFirst({
            where: { channelId: payload.channelId, userId },
            include: { channel: true },
        });

        if (!membership) {
            throw new ForbiddenException('You are not an active member of this channel.');
        }

        if (membership.isMuted) {
            throw new ForbiddenException('You are muted in this channel and cannot send messages.');
        }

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

        if (membership.channel.type === ChannelType.DIRECT) {
            const otherMember = await this.prisma.channelMember.findFirst({
                where: {
                    channelId: payload.channelId,
                    userId: { not: userId },
                },
            });

            if (otherMember) {
                this.eventEmitter.emit(WS_EVENTS.NOTIFICATION_DISPATCH, {
                    targetUserId: otherMember.userId,
                    notification: {
                        type: NotificationType.CHAT_MENTION,
                        title: `New message from ${newMessage.sender.username}`,
                        message: newMessage.content,
                        channelId: payload.channelId,
                    },
                });
            }
        }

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