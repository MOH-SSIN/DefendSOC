import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {
  RespondFriendRequestDto,
  SendFriendRequestDto,
} from './dto/friend-request.dto.js';
import { FriendshipsService } from './friendships.service.js';

@UseGuards(JwtAuthGuard)
@Controller('friends')
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) {}

  // GET /api/v1/friends -> Active accepted roster
  @Get()
  async getAcceptedFriends(@CurrentUser('userId') userId: string) {
    const friends = await this.friendshipsService.getAcceptedFriends(userId);
    return {
      success: true,
      data: friends,
    };
  }

  // GET /api/v1/friends/requests -> All pending requests (inbound & outbound)
  @Get('requests')
  async getPendingRequests(@CurrentUser('userId') userId: string) {
    const requests = await this.friendshipsService.getPendingRequests(userId);
    return {
      success: true,
      data: requests,
    };
  }

  // POST /api/v1/friends/requests (and legacy alias /friend-request-send)
  @Post(['requests', 'friend-request-send'])
  async sendFriendRequest(
    @CurrentUser('userId') senderId: string,
    @Body() payload: SendFriendRequestDto,
  ) {
    const friendship = await this.friendshipsService.sendFriendRequest(
      senderId,
      payload.receiverId,
      payload.message,
    );

    return {
      success: true,
      message: 'Friend request sent.',
      data: friendship,
    };
  }

  // PATCH /api/v1/friends/requests/respond (and legacy alias POST /friend-request-respond)
  @Patch('requests/respond')
  @Post('friend-request-respond')
  async respondToFriendRequest(
    @CurrentUser('userId') receiverId: string,
    @Body() payload: RespondFriendRequestDto,
  ) {
    const result = await this.friendshipsService.respondToFriendRequest(
      receiverId,
      payload.senderId,
      payload.status,
    );

    return {
      success: true,
      message: `Friend request ${payload.status.toLowerCase()}.`,
      data: result,
    };
  }

  // DELETE /api/v1/friends/:friendshipId (and legacy alias POST /friend-request-delete/:friendshipId)
  @Delete(':friendshipId')
  @Post('friend-request-delete/:friendshipId')
  async deleteFriendship(
    @CurrentUser('userId') userId: string,
    @Param('friendshipId', ParseUUIDPipe) friendshipId: string,
  ) {
    const result = await this.friendshipsService.deleteFriendship(
      userId,
      friendshipId,
    );

    return {
      success: true,
      message:
        result.previousStatus === 'PENDING'
          ? 'Friend request canceled.'
          : 'Friend removed from roster.',
      data: result,
    };
  }
}