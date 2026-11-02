import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

// @CurrentUser()
@Injectable()
export class FriendshipsService {
    constructor(private readonly prisma: PrismaService, private readonly chatGateway: ChatGateway) { }
    private async verifyUsersExist(senderId: string, receiverId: string): Promise<void> {
        const [sender, receiver] = await Promise.all([
            this.prisma.user.findUnique({ where: { id: senderId }, select: { id: true } }),
            this.prisma.user.findUnique({ where: { id: receiverId }, select: { id: true } }),
        ]);

        if (!sender || !receiver) {
            throw new BadRequestException('One or both users were not found.');
        }
    }
    private async verifyFriendshipExists(senderId: string, receiverId: string): Promise<void> {
        const existingFriendship = await this.prisma.friendship.findUnique({
            where: {
                senderId_receiverId: { senderId: senderId, receiverId: receiverId }
            }
        });

        if (!existingFriendship) {
            throw new BadRequestException('No friendship found between these users.');
        }
        // check if the friendship is already accepted
        if (existingFriendship.status === 'ACCEPTED') {
            throw new BadRequestException('Friendship has already been accepted.');
        }
    }

    // ================ SEND FRIENDSHIP REQUESTS =================
    async sendFriendRequest(senderId: string, receiverId: string, message?: string) {
        // 1. Sanity Check
        if (!senderId || !receiverId || senderId === receiverId) {
            throw new BadRequestException('Both senderId and receiverId are required, and they must be different.');
        }
        await this.verifyUsersExist(senderId, receiverId);
        const existingRequest = await this.prisma.friendship.findUnique({
            where: {
                senderId_receiverId: { senderId: senderId, receiverId: receiverId }
            }
        });

        if (existingRequest) {
            throw new ConflictException('A friend request already exists between these users.');
        }
        // 3. Create the Database Record
        const newFriendship = await this.prisma.friendship.create({
            data: {
                senderId: senderId,
                receiverId: receiverId,
                message: message || null,
            }
        });


        console.log(`💾 Friendship request saved in DB: ${newFriendship.id}`);
        return newFriendship;
    }
    // ================ SEND FRIENDSHIP RESPONSES =================
    async respondToFriendRequest(senderId: string, receiverId: string, status: 'ACCEPTED' | 'REJECTED') {
        // 1. Sanity Check (request validation)
        if (!senderId || !receiverId || senderId === receiverId || !['ACCEPTED', 'REJECTED'].includes(status)) {
            throw new BadRequestException('Both senderId and receiverId are required, and they must be different.');
        }
        await this.verifyUsersExist(senderId, receiverId);
        await this.verifyFriendshipExists(senderId, receiverId);
        // 2. Handle REJECTED (Hard Delete)
        if (status === 'REJECTED') {
            await this.prisma.friendship.delete({
                where: {
                    senderId_receiverId: { senderId: senderId, receiverId: receiverId }
                }
            });
            console.log(`🗑️ Friend request from ${senderId} was REJECTED and deleted.`);
            return { message: "Friend request rejected." };
        }

        // 4. Handle ACCEPTED (Update Status & Create Channel)
        if (status === 'ACCEPTED') {
            // 1. Update the friend status
            const acceptedFriend = await this.prisma.friendship.update({
                where: { senderId_receiverId: { senderId: senderId, receiverId: receiverId } }, // Ensure this matches your unique constraint
                data: { status: 'ACCEPTED' }
            });
            console.log(`✅ Friend request from ${senderId} was ACCEPTED.`);

            // 2. Create the unified Global DM Channel
            const newChannel = await this.prisma.channel.create({
                data: {
                    name: `dm_${senderId}_${receiverId}`,
                    type: 'DIRECT', // Matches your Prisma ChannelType enum
                    isPrivate: true,
                    workspaceId: null, // Explicitly null: This is a Global DM
                    // Create the junction rows in the ChannelMember table
                    members: {
                        create: [
                            { userId: senderId },
                            { userId: receiverId }
                        ]
                    }
                }
            });

            console.log(`💬 Global private channel created for ${senderId} and ${receiverId}: ${newChannel.id}`);

            // We return the channelId so the React frontend can immediately redirect them to the chat
            return {
                message: "Friend request accepted!",
                data: acceptedFriend,
                channelId: newChannel.id
            };
        }
    }

    // ================ FETCH FRIENDSHIP DATA =================
    async getAllAcceptedFriendships(userId: string) {
        const friendships = await this.prisma.friendship.findMany({
            where: {
                OR: [
                    { senderId: userId },
                    { receiverId: userId }
                ],
                status: 'ACCEPTED'
            },
            include: {
                sender: { select: { id: true, username: true, avatarUrl: true } },
                receiver: { select: { id: true, username: true, avatarUrl: true } }
            }
        });

        return friendships;
    }

    // ================ FETCH PENDING FRIENDSHIP REQUESTS =================
    async getAllPendingFriendships(userId: string) {
        const pendingRequests = await this.prisma.friendship.findMany({
            where: {
                receiverId: userId,
                status: 'PENDING'
            },
            include: {
                sender: { select: { id: true, username: true, avatarUrl: true } }
            }
        });

        return pendingRequests;
    }
}



