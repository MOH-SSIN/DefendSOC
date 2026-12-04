import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationType, Prisma, WorkspaceRole } from 'database-nest';
import { INTERNAL_EVENTS } from '../../common/constants/events.constant.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';

@Injectable()
export class InvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private handleUniqueViolation(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'This invitation conflicts with an existing invitation or SOC_ADMIN in this workspace.',
      );
    }
    throw error;
  }

  private async validateAndGetPendingInvitation(
    invitationId: string,
    userId: string,
    tx: Prisma.TransactionClient,
  ) {
    const invitation = await tx.invitation.findUnique({
      where: { id: invitationId },
      include: {
        invitedUser: {
          select: { username: true },
        },
        workspace: {
          select: { id: true, name: true },
        },
      },
    });

    if (!invitation || invitation.invitedUserId !== userId) {
      throw new NotFoundException('Invitation not found.');
    }

    return invitation;
  }

  async createInvitation(
    workspaceId: string,
    dto: CreateInvitationDto,
    senderUserId: string,
    senderRole: WorkspaceRole,
  ) {
    const { identifier, role, message } = dto;

    if (senderRole === 'SOC_ADMIN' && role !== 'ANALYST') {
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

    const targetUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
      },
    });

    if (!targetUser) {
      throw new NotFoundException(
        `User with identifier '${identifier}' does not exist.`,
      );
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
          status: 'ACTIVE',
        },
      });

      const pendingAdminInvitation = await this.prisma.invitation.findFirst({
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

    try {
      const { invitation, notification } = await this.prisma.$transaction(
        async (tx) => {
          const createdInvitation = await tx.invitation.create({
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

          const createdNotification = await tx.notification.create({
            data: {
              userId: invitedUserId,
              workspaceId: null,
              invitationId: createdInvitation.id,
              type: NotificationType.WORKSPACE_INVITE,
              title: 'Workspace invitation',
              message: `You have been invited to ${workspace.name}.`,
              isRead: false,
            },
          });

          return {
            invitation: createdInvitation,
            notification: createdNotification,
          };
        },
      );

      // Bridge to ChatGateway -> pushes WS_EVENTS.NOTIFICATION_NEW to user_${invitedUserId}
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
        targetUserId: invitedUserId,
        notification: {
          ...notification,
          senderId: senderUserId,
          referenceId: invitation.id,
        },
      });

      this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_INVITATION_CHANGED, {
        workspaceId,
        action: 'created',
      });

      return {
        message: 'Invitation sent successfully.',
        invitation,
      };
    } catch (error) {
      this.handleUniqueViolation(error);
    }
  }

  async getMyPendingInvitations(userId: string) {
    const invitations = await this.prisma.invitation.findMany({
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
        senderUser: {
          select: {
            id: true,
            username: true,
            email: true,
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
          select: {
            id: true,
            username: true,
            email: true,
            workspaceMembers: {
              select: {
                workspaceId: true,
                role: true,
              },
            },
          },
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
    try {
      const { invitation, membership, notification } =
        await this.prisma.$transaction(async (tx) => {
          const pendingInvitation = await this.validateAndGetPendingInvitation(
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

          const createdMembership = await tx.workspaceMember.create({
            data: {
              workspaceId: pendingInvitation.workspaceId,
              userId,
              role: pendingInvitation.role,
              status: 'ACTIVE',
            },
          });

          const channels = await tx.channel.findMany({
            where: {
              workspaceId: pendingInvitation.workspaceId,
              type: 'PUBLIC',
              isPrivate: false,
            },
            select: { id: true },
          });
          if (channels.length > 0) {
            await tx.channelMember.createMany({
              data: channels.map(({ id: channelId }) => ({ channelId, userId })),
              skipDuplicates: true,
            });
          }

          await tx.notification.updateMany({
            where: {
              userId,
              invitationId,
              type: NotificationType.WORKSPACE_INVITE,
              isRead: false,
            },
            data: { isRead: true },
          });

          const createdNotification = await tx.notification.create({
            data: {
              userId: pendingInvitation.senderUserId,
              workspaceId: pendingInvitation.workspaceId,
              type: NotificationType.WORKSPACE_INVITE_RESPONSE,
              title: 'Invitation accepted',
              message: `${pendingInvitation.invitedUser.username} accepted the invitation and joined ${pendingInvitation.workspace.name}.`,
              isRead: false,
            },
          });

          return {
            invitation: pendingInvitation,
            membership: createdMembership,
            notification: createdNotification,
          };
        });

      this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_MEMBER_CHANGED, {
        workspaceId: invitation.workspaceId,
        targetUserId: userId,
        action: 'created',
        member: { status: membership.status },
      });

      // Notify the workspace inviter in real time
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
        targetUserId: invitation.senderUserId,
        notification: {
          ...notification,
          senderId: userId,
          referenceId: invitation.workspaceId,
        },
      });

      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_REMOVED, {
        targetUserId: userId,
        type: NotificationType.WORKSPACE_INVITE,
        referenceId: invitationId,
      });

      this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_INVITATION_CHANGED, {
        workspaceId: invitation.workspaceId,
        action: 'accepted',
      });

      return {
        message:
          'Invitation accepted successfully. Welcome to the workspace!',
        invitation,
        membership,
      };
    } catch (error) {
      this.handleUniqueViolation(error);
    }
  }

  async rejectInvitation(invitationId: string, userId: string) {
    const { invitation, notification } = await this.prisma.$transaction(
      async (tx) => {
        const pendingInvitation = await this.validateAndGetPendingInvitation(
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

        await tx.notification.updateMany({
          where: {
            userId,
            invitationId,
            type: NotificationType.WORKSPACE_INVITE,
            isRead: false,
          },
          data: { isRead: true },
        });

        const createdNotification = await tx.notification.create({
          data: {
            userId: pendingInvitation.senderUserId,
            workspaceId: pendingInvitation.workspace.id,
            type: NotificationType.WORKSPACE_INVITE_RESPONSE,
            title: 'Invitation rejected',
            message: `${pendingInvitation.invitedUser.username} rejected the invitation to ${pendingInvitation.workspace.name}.`,
            isRead: false,
          },
        });

        return {
          invitation: pendingInvitation,
          notification: createdNotification,
        };
      },
    );

    // Notify the workspace inviter in real time
    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
      targetUserId: invitation.senderUserId,
      notification: {
        ...notification,
        senderId: userId,
        referenceId: invitation.workspace.id,
      },
    });

    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_REMOVED, {
      targetUserId: userId,
      type: NotificationType.WORKSPACE_INVITE,
      referenceId: invitationId,
    });

    this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_INVITATION_CHANGED, {
      workspaceId: invitation.workspace.id,
      action: 'rejected',
    });

    return {
      message: 'Invitation rejected successfully.',
      invitation,
    };
  }

  async cancelInvitation(
    workspaceId: string,
    invitationId: string,
    requesterRole: WorkspaceRole,
  ) {
    const existingInvitation = await this.prisma.invitation.findFirst({
      where: {
        id: invitationId,
        workspaceId,
        status: 'PENDING',
        ...(requesterRole === 'SOC_ADMIN' ? { role: 'ANALYST' } : {}),
      },
      select: {
        id: true,
        invitedUserId: true,
      },
    });

    if (!existingInvitation) {
      throw new NotFoundException('Pending invitation not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      const result = await tx.invitation.deleteMany({
        where: {
          id: invitationId,
          workspaceId,
          status: 'PENDING',
          ...(requesterRole === 'SOC_ADMIN' ? { role: 'ANALYST' } : {}),
        },
      });

      if (result.count !== 1) {
        throw new NotFoundException('Pending invitation not found.');
      }

      await tx.notification.deleteMany({
        where: {
          userId: existingInvitation.invitedUserId,
          invitationId,
          type: NotificationType.WORKSPACE_INVITE,
          isRead: false,
        },
      });
    });

    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_REMOVED, {
      targetUserId: existingInvitation.invitedUserId,
      type: NotificationType.WORKSPACE_INVITE,
      referenceId: invitationId,
    });

    this.eventEmitter.emit(INTERNAL_EVENTS.WORKSPACE_INVITATION_CHANGED, {
      workspaceId,
      action: 'cancelled',
    });

    return {
      message: 'Invitation cancelled successfully.',
    };
  }

  async searchUsersForInvitation(
    workspaceId: string,
    searchQuery: string,
    currentUserId: string,
  ) {
    const cleanQuery = searchQuery?.trim();

    if (!cleanQuery) {
      return [];
    }

    const [members, pendingInvitations] = await Promise.all([
      this.prisma.workspaceMember.findMany({
        where: {
          workspaceId,
        },
        select: {
          userId: true,
        },
      }),

      this.prisma.invitation.findMany({
        where: {
          workspaceId,
          status: 'PENDING',
        },
        select: {
          invitedUserId: true,
        },
      }),
    ]);

    const excludedUserIds = [
      currentUserId,
      ...members.map((member) => member.userId),
      ...pendingInvitations.map((invitation) => invitation.invitedUserId),
    ];

    return this.usersService.searchUsers(cleanQuery, excludedUserIds);
  }
}
