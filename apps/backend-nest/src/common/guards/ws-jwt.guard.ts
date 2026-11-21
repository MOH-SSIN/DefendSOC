import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

export type SocketMiddleware = (client: Socket, next: (err?: Error) => void) => void;

function extractCookieToken(cookieHeader?: string, cookieName = 'access_token'): string | undefined {
  if (!cookieHeader) return undefined;
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${cookieName}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : undefined;
}

export const createWsJwtMiddleware = (jwtService: JwtService): SocketMiddleware => {
  return (client: Socket, next) => {
    try {
      const authHeader = client.handshake.headers?.authorization;
      const cookieHeader = client.handshake.headers?.cookie;

      // 1. Check httpOnly cookie first (Browser), then auth payload / Bearer header (Postman)
      const token =
        extractCookieToken(cookieHeader, 'access_token') ||
        (client.handshake.auth?.token as string) ||
        (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined);

      if (!token) {
        console.warn(`❌ [Socket ${client.id}] Connection rejected: No token provided`);
        return next(new Error('Unauthorized: No token provided'));
      }

      // 2. Verify signature using the shared JWT_SECRET
      const decodedPayload = jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      const actualUserId = decodedPayload.sub || decodedPayload.id || decodedPayload.userId;

      if (!actualUserId) {
        console.warn(`❌ [Socket ${client.id}] Connection rejected: Malformed JWT payload`);
        return next(new Error('Unauthorized: Malformed JWT payload'));
      }

      // 3. Attach verified userId to socket RAM
      client.data.userId = actualUserId;
      console.log(`🛡️ JWT Verified: Authenticated socket [${client.id}] for userId=${actualUserId}`);
      next();
    } catch (error) {
      console.error(`❌ [Socket ${client.id}] Connection rejected: ${(error as Error).message}`);
      next(new Error('Unauthorized: Invalid or expired token'));
    }
  };
};