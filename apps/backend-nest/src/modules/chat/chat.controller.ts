import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('workspaces/:workspaceId/channels')
  async getWorkspaceChannels(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    return this.chatService.getWorkspaceChannels(workspaceId, userId);
  }

  @Get('workspaces/:workspaceId/members')
  async getWorkspaceChatMembers(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    return this.chatService.getWorkspaceChatMembers(workspaceId, userId);
  }

  /**
   * GET /api/v1/chat/dm-chat-channel?targetId=<uuid>&workspaceId=<optional-uuid>
   * Resolves (or provisions) a 1-on-1 DIRECT channel and hydrates the latest 30 messages.
   */
  @Get('dm-chat-channel')
  async getDmChatChannel(
    @CurrentUser('userId') userId: string,
    @Query('targetId', ParseUUIDPipe) targetId: string,
    @Query('workspaceId') workspaceId?: string,
  ) {
    const channel = await this.chatService.findOrCreateDmChannel(
      userId,
      targetId,
      workspaceId,
    );

    const messages = await this.chatService.getChannelMessages(
      channel.id,
      userId,
      30,
    );

    return {
      success: true,
      channelId: channel.id,
      messages,
      data: {
        channelId: channel.id,
        messages,
      },
    };
  }

  /**
   * GET /api/v1/chat/channels/:channelId/messages?limit=30&cursor=<oldestMessageId>
   * Cursor-based history pagination when scrolling up in a conversation.
   */
  @Get('channels/:channelId/messages')
  async getChannelMessages(
    @CurrentUser('userId') userId: string,
    @Param('channelId', ParseUUIDPipe) channelId: string,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
    @Query('cursor') cursor?: string,
  ) {
    const messages = await this.chatService.getChannelMessages(
      channelId,
      userId,
      limit,
      cursor,
    );

    return {
      success: true,
      data: messages,
    };
  }
}
