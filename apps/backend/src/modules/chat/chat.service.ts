import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ChatService {
    constructor(
        private readonly prisma: PrismaService
    ) { }

    private async verifyUserChannelExist(senderId: string, channelId: string): Promise<void> {
        // 1. Security Check: Is this user actually allowed in this room?
        const membership = await this.prisma.channelMember.findFirst({
            where: { channelId: channelId, userId: senderId },
        });

        if (!membership) {
            throw new ForbiddenException('You are not a member in this channel.');
        }
    }

    async getChannelMessages(channelId: string, userId: string, limit: number = 20) {
        await this.verifyUserChannelExist(userId, channelId);
        // 2. Fetch the history (Newest first)
        const messages = await this.prisma.message.findMany({
            where: { channelId: channelId },
            take: limit,
            orderBy: { createdAt: 'desc' }, // Grabs the most recent messages
            include: {
                sender: {
                    select: { id: true, username: true, avatarUrl: true }, // Attach sender details for UI
                },
            },
        });

        // 3. Reverse the array so the frontend receives them in chronological order (oldest to newest)
        return messages.reverse();
    }
}
