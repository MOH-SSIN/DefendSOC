import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { IncomingMessage } from 'node:http';
import type { ServerOptions, Socket } from 'socket.io';
import { JwtStrategy } from '../../modules/auth/strategies/jwt.strategy.js';
import type { JwtPayloadDecoded } from '../interfaces/jwt-payload.interface.js';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

interface AuthenticatedRequest {
  userId: string;
  expiresAt: number;
}

function extractCookieToken(cookieHeader?: string): string | undefined {
  if (!cookieHeader) return undefined;
  const prefix = 'access_token=';
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!match) return undefined;
  return decodeURIComponent(match.slice(prefix.length));
}

@Injectable()
export class WsJwtGuard {
  private readonly authenticatedRequests = new WeakMap<IncomingMessage, AuthenticatedRequest>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly jwtStrategy: JwtStrategy,
  ) {}

  readonly allowRequest: ServerOptions['allowRequest'] = (request, callback) => {
    void this.authenticate(request).then((session) => {
      this.authenticatedRequests.set(request, session);
      callback(null, true);
    }, () => callback('Unauthorized', false));
  };

  readonly bindSocketUser = (client: Socket, next: (error?: Error) => void): void => {
    const session = this.authenticatedRequests.get(client.request);
    if (!session || session.expiresAt <= Date.now()) return next(new Error('Unauthorized'));

    client.data.userId = session.userId;
    next();
  };

  private async authenticate(request: IncomingMessage): Promise<AuthenticatedRequest> {
    const { authorization, cookie } = request.headers;
    const token = extractCookieToken(cookie) ||
      (authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined);
    if (!token) throw new Error('Missing access token');

    const payload = await this.jwtService.verifyAsync<JwtPayloadDecoded>(token);
    if (typeof payload.sub !== 'string' || !payload.sub ||
        typeof payload.jti !== 'string' || !payload.jti || !Number.isFinite(payload.exp)) {
      throw new Error('Invalid access token');
    }

    const { userId } = await this.jwtStrategy.validate(payload);
    return { userId, expiresAt: payload.exp * 1000 };
  }
}
