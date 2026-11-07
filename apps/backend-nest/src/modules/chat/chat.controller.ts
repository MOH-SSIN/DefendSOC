import { Controller, Query, Body, Post, UseGuards, BadRequestException, Get } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ChatChannelDMDto } from './dto/chat-channel-dm.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@UseGuards(JwtAuthGuard)
@Controller('/chat')
export class ChatController {
    constructor(
        private readonly chatService: ChatService
    ) { }

    // ================ Get DM chat channel =================
    @Get('/dm-chat-channel')
    async getDmChatChannel(
        @CurrentUser('userId') id: string,
        @Query('targetId') targetId: string,
        @Query('workspaceId') workspaceId?: string
    ) {
        if (!targetId) throw new BadRequestException('targetId is required');
        console.log(`Fetching DM chat channel for userId: ${id}, targetId: ${targetId}, workspaceId: ${workspaceId}`);
        if (!id || !targetId) {
            throw new BadRequestException('Testing Mode: Missing userId or targetId in the request');
        }
        if (!workspaceId) {
            const [channelData, messages] = await Promise.all([
                this.chatService.findDmChannel(id, targetId),
                this.chatService.getChannelMessages(targetId, id, 10)
            ]);
            return { channelData, messages };
        } else {
            return await this.chatService.findWorkspaceDmChannel(targetId, id, workspaceId);
        }
    }

    // @Get('channels/:id/get-messages')
    // async getMessages(
    //     // ParseUUIDPipe instantly blocks fake IDs like /channels/hacked/messages
    //     @Param('id', ParseUUIDPipe) channelId: string,
    //     @Headers('userId') userId: string,
    //     @Query() query: GetMessagesQueryDto, // Applies the DTO to the URL Query string[cite: 9]
    // ) {
    //     if (!userId) {
    //         throw new BadRequestException('Testing Mode: Missing userId header');
    //     }

    //     // Since the DTO handles conversion and defaults, we can safely fallback to 50 here
    //     const finalLimit = query.limit || 50;

    //     return await this.chatService.getChannelMessages(channelId, userId, finalLimit);
    // }

}