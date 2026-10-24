import { Controller, Post, Body, Inject } from '@nestjs/common';
import { ChatGateway } from '../chat/chat.gateway.js';
// import { PrismaService } from '../prisma/prisma.service'; // You will need this soon!

@Controller('friends')
export class FriendshipsController {
  constructor(
    // 1. We inject your WebSocket Gateway directly into the HTTP Controller!
    @Inject(ChatGateway)
    private readonly chatGateway: ChatGateway,
    
    // private readonly prisma: PrismaService
  ) {}

  @Post('request')
  async sendFriendRequest(@Body() payload: { senderId: string; receiverId: string }) {
    
    // STEP 1: Save to Database (Prisma)
    // await this.prisma.friendship.create({ data: { ... } });
    console.log(`💾 Saved Friend Request from ${payload.senderId} to ${payload.receiverId} in DB`);

    // STEP 2: The Live Alert Dispatch (Using the Personal Room we just built!)
    const receiverRoom = `user_${payload.receiverId}`;
    
    this.chatGateway.server.to(receiverRoom).emit('alert.new', {
      type: 'FRIEND_REQUEST',
      message: `You have a new friend request from ${payload.senderId}!`,
      timestamp: new Date().toISOString(),
    });

    console.log(`🔔 Live alert dispatched to ${receiverRoom}`);

    // STEP 3: Return success to the sender's HTTP request
    return { success: true, message: 'Friend request sent and user notified!' };
  }
}
