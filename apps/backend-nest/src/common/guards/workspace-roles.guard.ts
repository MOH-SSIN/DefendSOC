import {
  Injectable,
  CanActivate,
  ExecutionContext,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { WorkspaceRole } from 'database-nest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { Reflector } from '@nestjs/core';


@Injectable()
export class WorkspaceRolesGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly prisma: PrismaService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const userId = request.user?.userId;

        const workspaceId = request.params.id || request.params.workspaceId;

        if (!userId || !workspaceId)
            throw new NotFoundException('Workspace not found');

        const membership = await this.prisma.workspaceMember.findUnique({
            where: {
                userId_workspaceId: { userId, workspaceId },
            },
        });

        if (!membership || membership.status !== 'ACTIVE') {
            throw new NotFoundException({
                message: `Workspace with ID '${workspaceId}' not found.`,
                code: 'WORKSPACE_ACCESS_REVOKED',
            });
        }

        request.workspaceMember = membership;

        const requiredRoles = this.reflector.getAllAndOverride<WorkspaceRole[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if  (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const hasRole = requiredRoles.includes(membership.role);
        if (!hasRole) {
            throw new ForbiddenException(
                'You do not have permission to perform this action in this workspace.',
            );
        }
        return true;
    }
}
