// import { Injectable, ConflictException } from '@nestjs/common';
// import { PrismaService } from '../../prisma/prisma.service.js'; // Adjust path if needed

// @Injectable()
// export class FriendshipsService {
//   constructor(private readonly prisma: PrismaService) {}

//   async sendFriendRequest(senderId: string, receiverId: string) {
//     if (senderId === receiverId) {
//       throw new ConflictException("You cannot send a friend request to yourself.");
//     }

//     // Check if a request already exists between these two users
//     const existingRequest = await this.prisma.friend.findUnique({
//       where: {
//         userId_friendId: { userId: senderId, friendId: receiverId }
//       }
//     });

//     if (existingRequest) {
//       throw new ConflictException("Friend request already exists.");
//     }

//     // Creates the row with the default 'PENDING' status
//     return await this.prisma.friend.create({
//       data: {
//         userId: senderId,
//         friendId: receiverId,
//       }
//     });
//   }
// }