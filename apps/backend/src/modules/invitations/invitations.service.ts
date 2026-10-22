import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { count } from 'console';

@Injectable()
export class InvitationsService {
    constructor ( private readonly prisma: PrismaService) {}

    async createInvitation(
        workspaceId: string,
        dto: CreateInvitationDto,
    ) {
        const { email, role, message } = dto;

        const targetUser = await this.prisma.user.findUnique({
            where: { email },
        });

        if (!targetUser) {
            throw new NotFoundException(
                `User with email '${email}' does not exist.`,
            )
        }

        const invitedUserId = targetUser.id;

        const existingMember = await this.prisma.workspaceMember.findUnique({
            where: {
                userId_workspaceId: {
                    userId: invitedUserId,
                    workspaceId: workspaceId,
                },
            },
        });

        if (existingMember) {
            throw new BadRequestException(
                'This user is already a member of this workspace.',
            );
        }

        const existingInvitation = await this.prisma.invitation.findUnique({
            where: {
                workspaceId_invitedUserId: {
                    workspaceId: workspaceId,
                    invitedUserId: invitedUserId,
                },
            },
        });

        if (existingInvitation) {
            if (existingInvitation.status === 'PENDING') {
                throw new BadRequestException(
                    'An invitation is already pending for this user in this workspace.',
                );
            }

            if (existingInvitation.status === 'REJECTED') {
                const updatedInvitation = await this.prisma.invitation.update({
                    where: { id: existingInvitation.id },
                    data: {
                        role: role,
                        message: message ?? null,
                        status: 'PENDING',
                    },
                    include: {
                        invitedUser: {
                            select: { id: true, username: true, email: true },
                        },
                    },
                });
                return {
                    message: 'Invitation re-sent successfully.',
                    invitation: updatedInvitation,
                };
            }
        }

        const newInvitation = await this.prisma.invitation.create({
            data: {
                workspaceId,
                invitedUserId,
                role,
                message,
                status: 'PENDING',
            },
            include: {
                invitedUser: {
                    select: { id: true, username: true, email: true },
                },
            },
        });

        return {
            message: 'Invitation sent successfully.',
            invitation: newInvitation,
        };
    }

    async getMyPendingInvitations(userId: string) {
        const invitations = await this.prisma.invitation.findMany ({
            where: {
                invitedUserId: userId,
                status: 'PENDING',
            },
            include: {
                workspace: {
                    select: {
                        id: true,
                        name: true,
                        description: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        return {
            count: invitations.length,
            invitations,
        };
    }

    async getWorkspaceInvitation(workspaceId: string) {
        const invitations = await this.prisma.invitation.findMany({
            where: { workspaceId },
            include: {
                invitedUser: {
                    select: { id: true, username: true, email: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return {
            count: invitations.length,
            invitations,
        };
    }
}
