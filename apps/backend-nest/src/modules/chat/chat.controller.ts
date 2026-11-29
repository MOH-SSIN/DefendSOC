import {
    BadRequestException,
    Controller,
    DefaultValuePipe,
    Get,
    Param,
    ParseIntPipe,
    ParseUUIDPipe,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
    constructor(private readonly chatService: ChatService) {}

    // GET /api/v1/chat/dm-chat-channel?targetId=...&workspaceId=...
    @Get('dm-chat-channel')
    async getDmChatChannel(
        @CurrentUser('userId') userId: string,
        @Query('targetId', ParseUUIDPipe) targetId: string,
        @Query('workspaceId') workspaceId?: string,
    ) {
        if (!userId) {
            throw new BadRequestException('Authenticated userId missing.');
        }

        if (!workspaceId) {
            const membership = await this.chatService.findDmChannel(userId, targetId);
            const messages = await this.chatService.getChannelMessages(membership.channelId, userId, 30);
            return { channelId: membership.channelId, messages };
        }

        const channel = await this.chatService.findOrCreateWorkspaceDmChannel(
            userId,
            targetId,
            workspaceId,
        );
        const messages = await this.chatService.getChannelMessages(channel.id, userId, 30);
        return { channelId: channel.id, messages };
    }

    // GET /api/v1/chat/channels/:channelId/messages?limit=30&cursor=<msgUuid>
    @Get('channels/:channelId/messages')
    async getChannelMessages(
        @CurrentUser('userId') userId: string,
        @Param('channelId', ParseUUIDPipe) channelId: string,
        @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
        @Query('cursor') cursor?: string,
    ) {
        const safeLimit = Math.min(Math.max(limit, 1), 100);
        const messages = await this.chatService.getChannelMessages(
            channelId,
            userId,
            safeLimit,
            cursor,
        );
        return { success: true, data: messages };
    }
}