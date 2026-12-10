import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service.js';
import { INTERNAL_EVENTS } from '../../common/constants/events.constant.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { WorkspaceRole, Prisma, NotificationType } from 'database-nest';

@Injectable()
export class WorkspaceMembersService {
    constructor (
        private readonly prisma: PrismaService,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    private readonly logger = new Logger(WorkspaceMembersService.name);

    // tell FastAPI to forget this user's cached membership.
    private async evictMembershipFromFastApi(userId: string) {
        const fastapiUrl = process.env.BACKEND_FASTAPI_URL || 'http://backend-fastapi:8000';
        const internalSecret = process.env.INTERNAL_WEBHOOK_SECRET;

        try {
            const response = await fetch(`${fastapiUrl}/api/internal/evict-membership`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'authorization': 'Bearer ' + internalSecret,
                },
                body: JSON.stringify({ userId }),
            });

            if (!response.ok)
                throw new Error(`FastAPI responded with status ${response.status}`);
        } catch (error) {
            this.logger.warn(`Could not evict membership cache for user ${userId}: ${(error as Error).message}`);
        }
    }

    private formatRole(role: WorkspaceRole): string {
        return role.toLowerCase().replace(/_/g, ' ');
    }

    private async validateMembershipExists(workspaceId: string, userId: string) {
        const membership = await this.prisma.workspaceMember.findUnique({
            where: {
                userId_workspaceId: {
                    userId: userId,
                    workspaceId: workspaceId,
                },
            },
        });

        if (!membership) {
            throw new NotFoundException('User is not a member of this workspace.');
        }

        return membership;
    }

	async findAll(workspaceId: string, requesterRole: WorkspaceRole) {
		const where: Prisma.WorkspaceMemberWhereInput = {
			workspaceId,
		};

		if (requesterRole === 'OWNER') {
			where.role = {
				in: ['SOC_ADMIN', 'ANALYST'],
			};
		} else if (requesterRole === 'SOC_ADMIN') {
			where.role = 'ANALYST';
        } else {
            throw new ForbiddenException(
                'Only workspace owners and SOC Admins can view the member management list.',
            );
        }

		const members = await this.prisma.workspaceMember.findMany({
			where,
			select: {
				id: true,
				role: true,
				status: true,
				createdAt: true,
				user: {
					select: {
						id: true,
						username: true,
						email: true,
						avatarUrl: true,
					},
				},
			},
			orderBy: {
				createdAt: 'asc',
			},
		});

		return {
			message: 'Workspace members retrieved successfully',
			count: members.length,
			members,
		};
	}


    async updateMember (
        workspaceId: string,
        targetUserId: string,
        dto: UpdateMemberDto,
        currentUserId: string,
        requesterRole: WorkspaceRole,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot modify your own role or status.',
            );
        }

        if (dto.role === undefined && dto.status === undefined) {
            throw new BadRequestException(
                'At least one field (role or status) must be provided.',
            );
        }

        const targetMember = await this.validateMembershipExists(
            workspaceId,
            targetUserId,
        );

        if (targetMember.role === 'OWNER') {
            throw new BadRequestException(
                'The workspace Owner cannot be modified.',
            );
        }

        if (requesterRole === 'SOC_ADMIN') {

            if (dto.role !== undefined) {
                throw new BadRequestException(
                    'SOC Admin cannot change member roles.',
                );
            }

            if (targetMember.role !== 'ANALYST') {
                throw new BadRequestException(
                    'SOC Admin can only modify Analyst members.',
                );
            }
        }

        if (requesterRole === 'OWNER' && dto.role === 'OWNER') {
            throw new BadRequestException(
                'You cannot assign the Owner role to another member.',
            );
        }

        if (
            requesterRole === 'OWNER' &&
            (
                (dto.role === 'SOC_ADMIN' && targetMember.role !== 'SOC_ADMIN') ||
                (
                    targetMember.role === 'SOC_ADMIN' &&
                    targetMember.status === 'DISABLED' &&
                    dto.status === 'ACTIVE' &&
                    (dto.role === undefined || dto.role === 'SOC_ADMIN')
                )
            )
        ) {
            const existingAdmin = await this.prisma.workspaceMember.findFirst({
                where: {
                    workspaceId,
                    role: 'SOC_ADMIN',
                    status: 'ACTIVE',
                },
            });

            if (existingAdmin) {
                throw new BadRequestException(
                    'This workspace already has an active SOC Admin.',
                );
            }

            const pendingAdminInvitation = await this.prisma.invitation.findFirst({
                where: {
                    workspaceId,
                    role: 'SOC_ADMIN',
                },
            });

            if (pendingAdminInvitation) {
                throw new BadRequestException(
                    'A SOC Admin invitation is pending for this workspace. Cancel it first before assigning a SOC Admin.',
                );
            }
        }

        try {
            const { updatedMember, notification, hasChanges } =
                await this.prisma.$transaction(async (tx) => {
                    const updatedMember = await tx.workspaceMember.update({
                        where: {
                            userId_workspaceId: {
                                userId: targetUserId,
                                workspaceId,
                            },
                        },
                        data: {
                            role: dto.role,
                            status: dto.status,
                        },
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    username: true,
                                    email: true,
                                    avatarUrl: true,
                                },
                            },
                        },
                    });

                    const changes: string[] = [];

                    if (dto.role !== undefined && dto.role !== targetMember.role) {
                        changes.push(
                            `your role has been changed from ${this.formatRole(targetMember.role)} to ${this.formatRole(updatedMember.role)}`,
                        );
                    }

                    if (
                        dto.status !== undefined &&
                        dto.status !== targetMember.status
                    ) {
                        changes.push(
                            updatedMember.status === 'DISABLED'
                                ? 'your workspace access has been disabled'
                                : 'your workspace access has been restored',
                        );
                    }

                    if (changes.length === 0) {
                        return {
                            updatedMember,
                            notification: null,
                            hasChanges: false,
                        };
                    }

                    const workspace = await tx.workspace.findUniqueOrThrow({
                        where: { id: workspaceId },
                        select: { name: true },
                    });

                    const notification = await tx.notification.create({
                        data: {
                            userId: targetUserId,
                            workspaceId: null,
                            type: NotificationType.WORKSPACE_MEMBER_UPDATED,
                            title: 'Workspace membership updated',
                            message: `In ${workspace.name}, ${changes.join(' and ')}.`,
                            isRead: false,
                        },
                    });

                    return {
                        updatedMember,
                        notification,
                        hasChanges: true,
                    };
                });

            if (notification) {
                this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
                    targetUserId,
                    notification: {
                        ...notification,
                        referenceId: workspaceId,
                    },
                });
            }

            if (hasChanges) {
                const wasDisabled =
                    targetMember.status !== 'DISABLED' &&
                    updatedMember.status === 'DISABLED';
                const roleChanged = targetMember.role !== updatedMember.role;

                if (wasDisabled || roleChanged) {
                    await this.evictMembershipFromFastApi(targetUserId);
                }

                this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_MEMBER_CHANGED, {
                    workspaceId,
                    targetUserId,
                    action: 'updated',
                    member: updatedMember,
                });
            }

            return {
                message: 'Workspace member updated successfully',
                updatedMember,
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException(
                    'This workspace already has an active SOC Admin.',
                );
            }
            throw error;
        }
    }

    async removeMember(
        workspaceId: string,
        targetUserId: string,
        currentUserId: string,
        requesterRole: WorkspaceRole,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot remove yourself from the workspace.',
            );
        }

        const targetMember = await this.validateMembershipExists(
            workspaceId,
            targetUserId,
        );

        if (targetMember.role === 'OWNER') {
            throw new BadRequestException(
                'The workspace Owner cannot be removed.',
            );
        }

        if (
            requesterRole === 'SOC_ADMIN' &&
            targetMember.role !== 'ANALYST'
        ) {
            throw new BadRequestException(
                'SOC Admin can only remove Analyst members.',
            );
        }

        const notification = await this.prisma.$transaction(async (tx) => {
            const workspace = await tx.workspace.findUniqueOrThrow({
                where: { id: workspaceId },
                select: { name: true },
            });

            const notification = await tx.notification.create({
                data: {
                    userId: targetUserId,
                    workspaceId: null,
                    type: NotificationType.WORKSPACE_MEMBER_REMOVED,
                    title: 'Removed from workspace',
                    message: `You have been removed from the workspace ${workspace.name}.`,
                    isRead: false,
                },
            });

            await tx.workspaceMember.delete({
                where: {
                    userId_workspaceId: {
                        userId: targetUserId,
                        workspaceId,
                    },
                },
            });

            return notification;
        });

        this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
            targetUserId,
            notification: {
                ...notification,
                referenceId: workspaceId,
            },
        });

        await this.evictMembershipFromFastApi(targetUserId);

        this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_MEMBER_CHANGED, {
            workspaceId,
            targetUserId,
            action: 'removed',
        });

        return {
            message: 'Workspace member removed successfully',
        };
    }

    async checkMembership(userId: string, slug: string) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                userId,
                status: 'ACTIVE',
                workspace: {
                    slug,
                },
            },
            select: {
                role: true,
                workspace: {
                    select: {
                        authToken: true,
                    },
                },
            },
        });

        if (!membership) {
            return {
                isMember: false,
                role: null,
                workspaceAuthToken: null,
            };
        }

        return {
            isMember: true,
            role: membership.role,
            workspaceAuthToken: membership.workspace.authToken,
        };
    }
}
