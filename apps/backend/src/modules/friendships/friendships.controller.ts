import { Controller, Post, Body, Inject } from '@nestjs/common';
import { ChatGateway } from '../chat/chat.gateway.js';
import { FriendshipsService } from './friendships.service.js';
import { RespondFriendRequestDto } from './dto/respond-friend-request.dto.js';
import { SendFriendRequestDto } from './dto/send-friend-request.dto.js';

@Controller('friends')
export class FriendshipsController {
  constructor(
    private readonly friendshipsService: FriendshipsService,
    @Inject(ChatGateway)
    private readonly chatGateway: ChatGateway,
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
}