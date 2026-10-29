import { Controller, Post, Body, Inject, Get, Req, Delete } from '@nestjs/common';
import { ChatGateway } from '../chat/chat.gateway.js';
import { FriendshipsService } from './friendships.service.js';
import { RespondFriendRequestDto } from './dto/respond-friend-request.dto.js';
import { SendFriendRequestDto } from './dto/send-friend-request.dto.js';

@Controller('friends')
export class FriendshipsController {
  constructor(
    private readonly friendshipsService: FriendshipsService,
    @Inject(ChatGateway)
    private readonly chatGateway: ChatGateway
  ) { }

  @Post('request')
  async sendFriendRequest(
    @Body() payload: SendFriendRequestDto
  ): Promise<{ success: boolean; message: string }> {
    // STEP 1: Call the Service (This actually triggers your sanity checks!)
    await this.friendshipsService.sendFriendRequest(
      payload.senderId,
      payload.receiverId,
      payload.message
    );

    // STEP 2: Notify the Receiver via WebSocket
    const personalRoom = `user_${payload.receiverId}`;
    this.chatGateway.server.to(personalRoom).emit('new.alert', {
      senderId: payload.senderId,
      message: payload.message || null,
      type: 'friend_request',
    });

    return {
      success: true,
      message: 'Friend request sent and user notified!'
    };
  }
  @Post('respond')
  async respondToFriendRequest(
    @Body() payload: RespondFriendRequestDto
  ): Promise<{ success: boolean; message: string; channelId?: string }> {

    const response = await this.friendshipsService.respondToFriendRequest(
      payload.senderId,
      payload.receiverId,
      payload.status
    );

    const personalRoom = `user_${payload.senderId}`;
    this.chatGateway.server.to(personalRoom).emit('new.alert', {
      receiverId: payload.receiverId,
      status: payload.status,
      type: 'friend_response',
      channelId: response?.channelId
    });

    return {
      success: true,
      message: `Friend requests ${payload.status.toLowerCase()} and user notified!`,
      channelId: response?.channelId // Returns the new channel ID to the receiver's frontend
    };
  }


  @Get('requests/accepted')
  async getAllAcceptedFriendships(@Req() req: any) {
    // Extracts the verified userId from the JWT payload
    const userId = req.user.userId || req.user.id || req.user.sub;
    return await this.friendshipsService.getAllAcceptedFriendships(userId);
  }

  @Get('requests/pending')
  async getAllPendingFriendships(@Req() req: any) {
    const userId = req.user.userId || req.user.id || req.user.sub;
    return await this.friendshipsService.getAllPendingFriendships(userId);
  }

  // @Delete('request/:senderId')
  // async cancelFriendRequest(
  //   @Req() req: any,
  // ) {
  //   const userId = req.user.userId || req.user.id || req.user.sub;
  //   const senderId = req.params.senderId;
  //   return await this.friendshipsService.cancelFriendRequest(userId, senderId);
  // }

  // @Delete('friend/:friendId')
  // async removeFriend(
  //   @Req() req: any,
  // ) {
  //   const userId = req.user.userId || req.user.id || req.user.sub;
  //   const friendId = req.params.friendId;
  //   return await this.friendshipsService.removeFriend(userId, friendId);
  // }

  // @Post('block-friend/:friendId')
  // async blockFriend(
  //   @Req() req: any,
  // ) {
  //   const userId = req.user.userId || req.user.id || req.user.sub;
  //   const friendId = req.params.friendId;
  //   return await this.friendshipsService.blockFriend(userId, friendId);
  // }

  // @Post('unblock-friend/:friendId')
  // async unblockFriend(
  //   @Req() req: any,
  // ) {
  //   const userId = req.user.userId || req.user.id || req.user.sub;
  //   const friendId = req.params.friendId;
  //   return await this.friendshipsService.unblockFriend(userId, friendId);
  // }
}