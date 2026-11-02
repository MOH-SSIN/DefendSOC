import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { WorkspaceRole, Prisma } from 'database';

@Injectable()
export class InvitationsService {
    constructor (
            private readonly prisma: PrismaService,
            private readonly notificationsService: NotificationsService,
        ) {}


    private async validateAndGetPendingInvitation(
        invitationId: string,
        userId: string,
        tx: Prisma.TransactionClient,
    ) {
        const invitation = await tx.invitation.findUnique({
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
                    },
                },
            },
        });

        if (!invitation) {
            throw new NotFoundException('Invitation not found.');
        }

        if (invitation.status !== 'PENDING') {
            throw new BadRequestException(
                'This invitation is no longer pending.',
            );
        }

        if (invitation.invitedUserId !== userId) {
            throw new ForbiddenException(
                'You are not authorized to access this invitation.',
            );
        }

        return invitation;
    }
    
    async createInvitation(
        workspaceId: string,
        dto: CreateInvitationDto,
        senderUserId: string,
        senderRole: WorkspaceRole
    ) {
        const { email, role, message } = dto;
        
        if (
            senderRole === 'SOC_ADMIN' &&
            role !== 'ANALYST'
        ) {
            throw new ForbiddenException(
                'SOC_ADMIN can only invite users as ANALYST.',
            );
        }
        
        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: { name: true },
        });
        
        if (!workspace) {
            throw new NotFoundException('Workspace not found.');
        }
        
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
                throw new BadRequestException(
                    'An invitation is already pending for this user in this workspace.',
                );
        }

        if (senderRole === 'OWNER' && role === 'SOC_ADMIN') {
            const existingAdmin = await this.prisma.workspaceMember.findFirst({
                where: {
                    workspaceId,
                    role: 'SOC_ADMIN',
                },
            });

            const pendingAdminInvitation =
                await this.prisma.invitation.findFirst({
                    where: {
                        workspaceId,
                        role: 'SOC_ADMIN',
                        status: 'PENDING',
                    },
                });

            if (existingAdmin || pendingAdminInvitation) {
                throw new BadRequestException(
                    'A SOC_ADMIN already exists or has already been invited to this workspace.',
                );
            }
        }

        return this.prisma.$transaction(async (tx) => {
            let invitation;
            let responseMessage: string;

            invitation = await tx.invitation.create({
                data: {
                    workspaceId,
                    invitedUserId,
                    senderUserId,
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
                senderUser: {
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
        return this.prisma.$transaction(async (tx) => {

            const invitation = await this.validateAndGetPendingInvitation(
                invitationId,
                userId,
                tx,
            );

            const result = await tx.invitation.deleteMany({
                where: {
                    id: invitationId,
                    invitedUserId: userId,
                    status: 'PENDING',
                },
            });

            if (result.count !== 1) {
                throw new BadRequestException(
                    'This invitation is no longer pending.',
                );
            }

            const membership = await tx.workspaceMember.create({
                data: {
                    workspaceId: invitation.workspaceId,
                    userId,
                    role: invitation.role,
                    status: 'ACTIVE',
                },
            });

            await this.notificationsService.createNotification(
                {
                    userId: invitation.senderUserId,
                    workspaceId: invitation.workspaceId,
                    type: 'WORKSPACE_INVITE_RESPONSE',
                    title: 'Invitation accepted',
                    message: `${invitation.invitedUser.username} accepted the invitation and joined ${invitation.workspace.name}.`,
                },
                tx,
            );

            return {
                message:
                    'Invitation accepted successfully. Welcome to the workspace!',
                invitation,
                membership,
            };
        });
    }

    async rejectInvitation(invitationId: string, userId: string) {
        return this.prisma.$transaction(async (tx) => {
            const invitation = await this.validateAndGetPendingInvitation(
                invitationId,
                userId,
                tx,
            );

            const result = await tx.invitation.deleteMany({
                where: {
                    id: invitationId,
                    invitedUserId: userId,
                    status: 'PENDING',
                },
            });

            if (result.count !== 1) {
                throw new BadRequestException(
                    'This invitation is no longer pending.',
                );
            }

            await this.notificationsService.createNotification(
                {
                    userId: invitation.senderUserId,
                    workspaceId: invitation.workspace.id,
                    type: 'WORKSPACE_INVITE_RESPONSE',
                    title: 'Invitation rejected',
                    message: `${invitation.invitedUser.username} rejected the invitation to ${invitation.workspace.name}.`,
                },
                tx,
            );

            return {
                message: 'Invitation rejected successfully.',
                invitation,
            };
        });
    }
}
