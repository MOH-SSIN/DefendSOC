import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedSocket } from '../guards/ws-jwt.guard.js';

export const WsUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    // Switch the context to WebSockets instead of HTTP
    const client = ctx.switchToWs().getClient<AuthenticatedSocket>();
    return client.data.userId;
  },
);