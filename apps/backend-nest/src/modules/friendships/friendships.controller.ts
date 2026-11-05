import { Controller, Post, Body, Inject, Get, UseGuards, Param, Query, BadRequestException } from '@nestjs/common';
import { ChatGateway } from '../chat/chat.gateway.js';
import { FriendshipsService } from './friendships.service.js';
import { RespondFriendRequestDto } from './dto/respond-friend-request.dto.js';
import { SendFriendRequestDto } from './dto/send-friend-request.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendshipsController {
  constructor(
    private readonly friendshipsService: FriendshipsService,
    // @Inject(ChatGateway)
    // private readonly chatGateway: ChatGateway
  ) { }

  // =============== GET ALL FRIENDSHIPS =================
  @Get('requests')
  async getAllFriendships(
    @CurrentUser('userId') id: string
  ) {
    console.log(`Fetching all friendships for userId: ${id}`);
    if (!id) {
      throw new BadRequestException('User ID is required to fetch friendships.');
    }
    return await this.friendshipsService.getAllFriendships(id);
  }
  // =============== GET FRIENDSHIPS BY STATUS (ACCEPTED, PENDING, REJECTED) =================
  @Get('requests/status')
  async getAllFriendshipsByStatus(
    @CurrentUser('userId') id: string,
    @Query('status') status?: string
  ) {
    console.log(`Fetching all friendships for userId: ${id} with status: ${status}`);
    if (!id) {
      throw new BadRequestException('User ID is required to fetch friendships.');
    }
    if (!status) {
      throw new BadRequestException('Status is required to fetch friendships.');
    }
    if (!['ACCEPTED', 'PENDING', 'REJECTED'].includes(status)) {
      throw new BadRequestException('Invalid status provided. Must be one of ACCEPTED, PENDING, or REJECTED.');
    }
    console.log(`Fetching all friendship requests for id: ${id} with status: ${status}`);
    return await this.friendshipsService.getFriendshipsByStatus(id, status as 'ACCEPTED' | 'PENDING' | 'REJECTED');
  }
  // =============== SEND FRIENDSHIP REQUESTS =================
  @Post('friend-request-send')
  async sendFriendRequest(
    @CurrentUser('userId') senderId: string,
    @Body() payload: SendFriendRequestDto,
  ) {
    const friendship = await this.friendshipsService.sendFriendRequest(
      senderId,
      payload.targetId,
      payload.message,
    );

    return {
      success: true,
      data: friendship,
      message: 'Friend request sent successfully.'
    };
  }
  // =============== RESPOND TO FRIENDSHIP REQUESTS =================
  @Post('friend-request-respond')
  async respondToFriendRequest(
    @CurrentUser('userId') receiverId: string, // Extract receiver ID from JWT
    @Body() payload: RespondFriendRequestDto
  ) {
    const response = await this.friendshipsService.respondToFriendRequest(
      payload.senderId,
      receiverId,
      payload.status
    );

    return {
      success: true,
      message: `Friend request ${payload.status.toLowerCase()} successfully`,
      data: response
    };
  }
  // =============== Delete FRIENDSHIP =================
  @Post('friend-request-delete/:friendshipId')
  async deleteFriendship(
    @CurrentUser('userId') userId: string,
    @Param('friendshipId') friendshipId: string
  ) {
    const response = await this.friendshipsService.deleteFriendship(userId, friendshipId);

    return {
      success: true,
      message: 'Friendship deleted successfully',
      data: response
    };
  }

  // 
}
