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
  const prefix = `${cookieName}=`;
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!match) return undefined;
  return decodeURIComponent(match.slice(prefix.length));
}

export const createWsJwtMiddleware = (jwtService: JwtService): SocketMiddleware => {
  return (client: Socket, next) => {
    try {
      const authHeader = client.handshake.headers?.authorization;
      const cookieHeader = client.handshake.headers?.cookie;

      const token =
        extractCookieToken(cookieHeader, 'access_token') ||
        (client.handshake.auth?.token as string | undefined) ||
        (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

      if (!token) {
        return next(new Error('Unauthorized: No authentication token provided'));
      }

      const decoded = jwtService.verify<{ sub?: string; id?: string; userId?: string }>(token, {
        secret: process.env.JWT_SECRET,
      });

      const userId = decoded.sub || decoded.id || decoded.userId;
      if (!userId) {
        return next(new Error('Unauthorized: Invalid JWT payload'));
      }

      client.data.userId = userId;
      next();
    } catch {
      next(new Error('Unauthorized: Invalid or expired token'));
    }
  };
};