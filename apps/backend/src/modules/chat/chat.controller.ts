import { Controller, Get, Param, Query, Headers, BadRequestException, Body, Post, ParseUUIDPipe } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { GetMessagesQueryDto } from './dto/get-channel-messages.dto.js';

@Controller('/chat')
export class ChatController {
    constructor(private readonly chatService: ChatService) { }

    @Get('channels/:id/get-messages')
    async getMessages(
        // ParseUUIDPipe instantly blocks fake IDs like /channels/hacked/messages
        @Param('id', ParseUUIDPipe) channelId: string,
        @Headers('userId') userId: string,
        @Query() query: GetMessagesQueryDto, // Applies the DTO to the URL Query string[cite: 9]
    ) {
        if (!userId) {
            throw new BadRequestException('Testing Mode: Missing userId header');
        }

        // Since the DTO handles conversion and defaults, we can safely fallback to 50 here
        const finalLimit = query.limit || 50;

        return await this.chatService.getChannelMessages(channelId, userId, finalLimit);
    }


}