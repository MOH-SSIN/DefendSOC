import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { WorkspaceMember } from 'database-nest';

export const CurrentMember = createParamDecorator(
  (data: keyof WorkspaceMember | undefined, ctx: ExecutionContext) => {
    const member = ctx.switchToHttp().getRequest().workspaceMember as WorkspaceMember;
    return data ? member?.[data] : member;
  },
);
