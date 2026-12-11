import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { FriendshipStatus } from 'database-nest';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {
  RespondFriendRequestDto,
  SendFriendRequestDto,
} from './dto/friend-request.dto.js';
import { FriendshipsService } from './friendships.service.js';

@UseGuards(JwtAuthGuard, ThrottlerGuard)
@Controller('friends')
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) { }

  // GET /api/v1/friends -> Accepted friends roster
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

  // GET /api/v1/friends/requests/status?status=PENDING|ACCEPTED
  @Get('requests/status')
  async getFriendshipsByStatus(
    @CurrentUser('userId') userId: string,
    @Query('status') status?: FriendshipStatus,
  ) {
    const data = status === FriendshipStatus.ACCEPTED
      ? await this.friendshipsService.getAcceptedFriends(userId)
      : await this.friendshipsService.getPendingRequests(userId);

    return {
      success: true,
      data,
    };
  }

  // POST /api/v1/friends/requests & POST /api/v1/friends/friend-request-send
  @Post(['requests', 'friend-request-send'])
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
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

  // POST /api/v1/friends/friend-request-respond
  @Post('friend-request-respond')
  async respondToFriendRequestPost(
    @CurrentUser('userId') receiverId: string,
    @Body() payload: RespondFriendRequestDto,
  ) {
    return this.handleRespondToFriendRequest(receiverId, payload);
  }

  // PATCH /api/v1/friends/requests/respond
  @Patch('requests/respond')
  async respondToFriendRequestPatch(
    @CurrentUser('userId') receiverId: string,
    @Body() payload: RespondFriendRequestDto,
  ) {
    return this.handleRespondToFriendRequest(receiverId, payload);
  }

  private async handleRespondToFriendRequest(
    receiverId: string,
    payload: RespondFriendRequestDto,
  ) {
    const result = await this.friendshipsService.respondToFriendRequest(
      payload.senderId,
      receiverId,
      payload.status,
    );

    return {
      success: true,
      message: `Friend request ${payload.status.toLowerCase()}.`,
      ...result,
    };
  }

  // DELETE /api/v1/friends/:friendshipId
  @Delete(':friendshipId')
  async deleteFriendship(
    @CurrentUser('userId') userId: string,
    @Param('friendshipId', ParseUUIDPipe) friendshipId: string,
  ) {
    return this.friendshipsService.deleteFriendship(userId, friendshipId);
  }

  // POST /api/v1/friends/friend-request-delete/:friendshipId
  @Post('friend-request-delete/:friendshipId')
  async deleteFriendRequestPost(
    @CurrentUser('userId') userId: string,
    @Param('friendshipId', ParseUUIDPipe) friendshipId: string,
  ) {
    return this.friendshipsService.deleteFriendship(userId, friendshipId);
  }
}
