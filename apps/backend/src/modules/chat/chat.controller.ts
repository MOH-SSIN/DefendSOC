import { Body, Controller, Post } from '@nestjs/common';
import { GetChannelMessagesDto } from './dto/send-message.dto.js';
import { FriendshipsService } from '../friendships/friendships.service.js';
import { ChatService } from './chat.service.js';

@Controller('chat')
export class ChatController {
    constructor(
        private readonly chatService: ChatService
    ) { }

    @Post('channel/:id/messages')
    async getChannelMessages(
        @Body() payload: GetChannelMessagesDto
    ): Promise<{ success: boolean; message: string }> {
        // 3. Here you would typically save the message to the database
        console.log(`💬 Message from ${payload.senderId} to ${payload.channelId}: "${payload.limit}"`);

        const channelMessages = await this.chatService.getChannelMessages(
            payload.channelId,
            payload.senderId,
            payload.limit
        );

        return {
            success: true,
            message: `Retrieved ${channelMessages.length} messages from channel ${payload.channelId}`,
        };
    }

}