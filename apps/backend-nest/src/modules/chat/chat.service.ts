import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ChatService {
    constructor(
        private readonly prisma: PrismaService) { }

    private async verifyUserChannelExist({ senderId, channelId }: { senderId: string; channelId: string; }): Promise<void> {
        const membership = await this.prisma.channelMember.findFirst({
            where: { channelId: channelId, userId: senderId },
        });

        if (!membership) {
            throw new BadRequestException('You are not a member in this channel.');
        }
    }

    async getChannelMessages(channelId: string, userId: string, limit: number) {
        console.log(`💬 Fetching messages for channel ${channelId} by user ${userId}`);
        await this.verifyUserChannelExist({ senderId: userId, channelId });
        const messages = await this.prisma.message.findMany({
            where: { channelId: channelId },
            take: limit,
            orderBy: { createdAt: 'desc' }, // Grabs the most recent messages
            include: {
                sender: {
                    select: { username: true, avatarUrl: true }, // Attach sender details for UI
                },
            },
        });
        console.log(`💬 Retrieved ${messages.length} messages for channel ${channelId} by user ${userId}`);
        // 3. Reverse the array
        return messages.map(msg => ({
            id: msg.id,
            content: msg.content,
            createdAt: msg.createdAt,
            sender: {
                username: msg.sender.username,
                avatarUrl: msg.sender.avatarUrl,
            },
        })).reverse();
    }

    async sendMessageInChannel({ senderId, channelId, content }: { senderId: string; channelId: string; content: string; }) {
        console.log(`💬 Sending message in channel ${channelId} by user ${senderId}`);
        await this.verifyUserChannelExist({ senderId, channelId });
        const message = await this.prisma.message.create({
            data: {
                content,
                senderId,
                channelId,
            },
        });
        console.log(`💬 Message sent in channel ${channelId} by user ${senderId}`);
        return message;
    }
}
