import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';

@Injectable()
export class InvitationsService {
    constructor ( private readonly prisma: PrismaService) {}


    private async validateAndGetPendingInvitation(invitationId: string, userId: string) {
        const invitation = await this.prisma.invitation.findUnique({
            where: { id: invitationId },
        });
        
        if (!invitation) {
            throw new NotFoundException('Invitation not found.');
        }

        if (invitation.status !== 'PENDING') {
            throw new BadRequestException(`This invitation has already been ${invitation.status.toLowerCase()}.`);
        }

        if (invitation.invitedUserId !== userId) {
            throw new ForbiddenException('You are not authorized to access this invitation.');
        }

        return invitation;
    }
    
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

            if (existingInvitation.status === 'REJECTED' ||
                existingInvitation.status === 'ACCEPTED'
            ) {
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

    async acceptInvitation(invitationId: string, userId: string) {
        await this.validateAndGetPendingInvitation(invitationId, userId);

        return this.prisma.$transaction(async (tx) => {
            const result = await tx.invitation.updateMany({
                where: {
                    id: invitationId,
                    invitedUserId: userId,
                    status: 'PENDING',
                },
                data: {
                    status: 'ACCEPTED',
                },
            });

            if (result.count !== 1) {
                throw new BadRequestException(
                    'This invitation is no longer pending.',
                );
            }

            const updatedInvitation = await tx.invitation.findUniqueOrThrow({
                where: { id: invitationId },
            });

            const membership = await tx.workspaceMember.create({
                data: {
                    workspaceId: updatedInvitation.workspaceId,
                    userId,
                    role: updatedInvitation.role,
                },
            });

            return {
                message: 'Invitation accepted successfully. Welcome to the workspace!',
                invitation: updatedInvitation,
                membership,
            };
        });
    }

    async rejectInvitation(invitationId: string, userId: string) {
        await this.validateAndGetPendingInvitation(invitationId, userId);

        const result = await this.prisma.invitation.updateMany({
            where: {
                id: invitationId,
                invitedUserId: userId,
                status: 'PENDING',
            },
            data: {
                status: 'REJECTED',
            },
        });

        if (result.count !== 1) {
            throw new BadRequestException(
                'This invitation is no longer pending.',
            );
        }

        const updatedInvitation = await this.prisma.invitation.findUniqueOrThrow({
            where: { id: invitationId },
        });

        return {
            message: 'Invitation rejected successfully.',
            invitation: updatedInvitation,
        };
    }
}
