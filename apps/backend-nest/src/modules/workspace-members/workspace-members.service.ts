import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { WorkspaceRole, Prisma } from 'database-nest';

@Injectable()
export class WorkspaceMembersService {
    constructor (
            private readonly prisma: PrismaService,
            private readonly notificationsService: NotificationsService,
        ) {}


    private formatRole(role: WorkspaceRole): string {
        return role
            .toLowerCase()
            .replace(/_/g, ' ');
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
            throw new NotFoundException(
                `User with ID '${userId}' is not a member of this workspace.`,
            );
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
		} else if (requesterRole === 'ANALYST') {
			where.role = {
				in: ['SOC_ADMIN', 'ANALYST'],
			};
			where.status = 'ACTIVE';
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
                'The workspace OWNER cannot be modified.',
            );
        }

        if (requesterRole === 'SOC_ADMIN') {

            if (dto.role !== undefined) {
                throw new BadRequestException(
                    'SOC_ADMIN cannot change member roles.',
                );
            }

            if (targetMember.role !== 'ANALYST') {
                throw new BadRequestException(
                    'SOC_ADMIN can only modify ANALYST members.',
                );
            }
        }

        if (requesterRole === 'OWNER' && dto.role === 'OWNER') {
            throw new BadRequestException(
                'You cannot assign the OWNER role to another member.',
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
                    'This workspace already has an active SOC_ADMIN.',
                );
            }

            const pendingAdminInvitation = await this.prisma.invitation.findFirst({
                where: {
                    workspaceId,
                    role: 'SOC_ADMIN',
                    status: 'PENDING',
                },
            });

            if (pendingAdminInvitation) {
                throw new BadRequestException(
                    'A SOC_ADMIN invitation is pending for this workspace. Cancel it first before assigning a SOC_ADMIN.',
                );
            }
        }

        try {
            const updatedMember = await this.prisma.$transaction(async (tx) => {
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
                            },
                        },
                        workspace: {
                            select: {
                                name: true,
                            },
                        },
                    },
                });

                const changes: string[] = [];

                if (
                    dto.role !== undefined &&
                    dto.role !== targetMember.role
                ) {
                    changes.push(
                        `your role has been changed from ${this.formatRole(targetMember.role)} to ${this.formatRole(updatedMember.role)}`
                    );
                }

                if (
                    dto.status !== undefined &&
                    dto.status !== targetMember.status
                ) {
                    if (updatedMember.status === 'DISABLED') {
                        changes.push('your workspace access has been disabled');
                    } else {
                        changes.push('your workspace access has been restored');
                    }
                }

                if (changes.length > 0) {
                    await this.notificationsService.createNotification(
                        {
                            userId: targetUserId,
                            workspaceId: null,
                            type: 'WORKSPACE_MEMBER_UPDATED',
                            title: 'Workspace membership updated',
                            message: `In ${updatedMember.workspace.name}, ${changes.join(' and ')}.`,
                        },
                        tx,
                    );
                }

                return updatedMember;
            });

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
                    'This workspace already has an active SOC_ADMIN.',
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
                'The workspace OWNER cannot be removed.',
            );
        }

        if (
            requesterRole === 'SOC_ADMIN' &&
            targetMember.role !== 'ANALYST'
        ) {
            throw new BadRequestException(
                'SOC_ADMIN can only remove ANALYST members.',
            );
        }

        await this.prisma.$transaction(async (tx) => {

            const workspace = await tx.workspace.findUniqueOrThrow({
                where: {
                    id: workspaceId,
                },
                select: {
                    name: true,
                },
            });

            await this.notificationsService.createNotification(
                {
                    userId: targetUserId,
                    workspaceId: null,
                    type: 'WORKSPACE_MEMBER_REMOVED',
                    title: 'Removed from workspace',
                    message: `You have been removed from the workspace ${workspace.name}.`,
                },
                tx,
            );

            await tx.workspaceMember.delete({
                where: {
                    userId_workspaceId: {
                        userId: targetUserId,
                        workspaceId,
                    },
                },
            });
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
