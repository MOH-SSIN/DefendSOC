import { SetMetadata } from '@nestjs/common';
import { WorkspaceRole } from 'database-nest';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: WorkspaceRole[]) => SetMetadata(ROLES_KEY, roles);

// -> Reflect.defineMetadata('roles', ['ADMIN'], targetMethod);
