import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class InvitationsService {
    constructor (
            private readonly prisma: PrismaService,
            private readonly notificationsService: NotificationsService,
        ) {}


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
        }

        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: { name: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace not found.');
        }
        
        return this.prisma.$transaction(async (tx) => {
            let invitation;
            let responseMessage: string;

            if (existingInvitation) {
                invitation = await tx.invitation.update({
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
                responseMessage = 'Invitation re-sent successfully.';
            } else {
                invitation = await tx.invitation.create({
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
                responseMessage = 'Invitation sent successfully.';
            }
            await this.notificationsService.createNotification(
                {
                    userId: invitedUserId,
                    workspaceId: null,
                    type: 'WORKSPACE_INVITE',
                    title: 'Workspace invitation',
                    message: `You have been invited to ${workspace.name}.`,
                },
                tx,
            );

            return {
                message: responseMessage,
                invitation: invitation,
            };
        });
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
                include: {
                    invitedUser: {
                        select: {
                            username: true,
                        },
                    },
                    workspace: {
                        select: {
                            id: true,
                            name: true,
                            ownerId: true,
                        },
                    },
                },
            });

            const membership = await tx.workspaceMember.create({
                data: {
                    workspaceId: updatedInvitation.workspaceId,
                    userId,
                    role: updatedInvitation.role,
                },
            });

            await this.notificationsService.createNotification(
                {
                    userId: updatedInvitation.workspace.ownerId,
                    workspaceId: updatedInvitation.workspaceId,
                    type: 'WORKSPACE_INVITE_RESPONSE',
                    title: 'Invitation accepted',
                    message: `${updatedInvitation.invitedUser.username} accepted the invitation and joined ${updatedInvitation.workspace.name}.`,
                },
                tx,
            );

            return {
                message: 'Invitation accepted successfully. Welcome to the workspace!',
                invitation: updatedInvitation,
                membership,
            };
        });
    }

    async rejectInvitation(invitationId: string, userId: string) {
        await this.validateAndGetPendingInvitation(invitationId, userId);


        return this.prisma.$transaction(async (tx) => {
            const result = await tx.invitation.updateMany({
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
    
            const updatedInvitation = await tx.invitation.findUniqueOrThrow({
                where: { id: invitationId },
                include: {
                    invitedUser: {
                        select: {
                            username: true,
                        },
                    },
                    workspace: {
                        select: {
                            id: true,
                            name: true,
                            ownerId: true,
                        },
                    },
                },
            });

            await this.notificationsService.createNotification(
                {
                    userId: updatedInvitation.workspace.ownerId,
                    workspaceId: updatedInvitation.workspace.id,
                    type: 'WORKSPACE_INVITE_RESPONSE',
                    title: 'Invitation rejected',
                    message: `${updatedInvitation.invitedUser.username} rejected the invitation to ${updatedInvitation.workspace.name}.`,
                },
                tx,
            );
    
            return {
                message: 'Invitation rejected successfully.',
                invitation: updatedInvitation,
            };
        });
    }
}
