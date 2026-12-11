import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { ChatService } from './chat.service.js';
import {
  CreateWorkspaceChannelDto,
  MarkChannelReadDto,
} from './dto/chat.dto.js';

@Controller('chat')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('workspaces/:workspaceId/channels')
  async getWorkspaceChannels(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    return this.chatService.getWorkspaceChannels(workspaceId, userId);
  }

  @Post('workspaces/:workspaceId/channels')
  @UseGuards(WorkspaceRolesGuard)
  @Roles('OWNER', 'SOC_ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async createWorkspaceChannel(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateWorkspaceChannelDto,
  ) {
    const channel = await this.chatService.createWorkspaceChannel(
      workspaceId,
      userId,
      dto.name,
    );
    return { success: true, channel };
  }

  @Delete('workspaces/:workspaceId/channels/:channelId')
  @UseGuards(WorkspaceRolesGuard)
  @Roles('OWNER', 'SOC_ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteWorkspaceChannel(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('channelId', ParseUUIDPipe) channelId: string,
  ) {
    await this.chatService.deleteWorkspaceChannel(workspaceId, userId, channelId);
  }

  @Get('workspaces/:workspaceId/members')
  async getWorkspaceChatMembers(
    @CurrentUser('userId') userId: string,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    return this.chatService.getWorkspaceChatMembers(workspaceId, userId);
  }

  @Get('friend-dm-previews')
  async getFriendDmPreviews(@CurrentUser('userId') userId: string) {
    const previews = await this.chatService.getFriendDmPreviews(userId);
    return { success: true, data: { previews } };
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

  @Post('channels/:channelId/read')
  @HttpCode(HttpStatus.OK)
  async markChannelRead(
    @CurrentUser('userId') userId: string,
    @Param('channelId', ParseUUIDPipe) channelId: string,
    @Body() dto: MarkChannelReadDto,
  ) {
    return this.chatService.markChannelRead(userId, channelId, dto.messageId);
  }
}
