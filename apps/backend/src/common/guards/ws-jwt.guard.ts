import { CanActivate, ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface SocketUserPayload {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Runs on every @SubscribeMessage() event when decorated with @UseGuards(WsJwtGuard)
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient<Socket>();

    // Fast path: If handleConnection already authenticated this socket, allow it!
    if (client.data?.user) {
      return true;
    }

    const user = await this.validateSocketHandshake(client);
    if (!user) {
      throw new WsException('Unauthorized: Invalid or missing WebSocket credentials');
    }

    client.data.user = user;
    return true;
  }

  /**
   * Runs during initial connection upgrade (handleConnection)
   */
  async validateSocketHandshake(client: Socket): Promise<SocketUserPayload | null> {
    try {
      // 1. DEV BYPASS: Allow testing in Postman with header `x-mock-user-id`
      const mockUserId =
        (client.handshake.headers['x-mock-user-id'] as string) ||
        (client.handshake.auth?.mockUserId as string);

      if (process.env.NODE_ENV !== 'production' && mockUserId) {
        const mockUser = await this.prisma.user.findUnique({
          where: { id: mockUserId },
          select: { id: true, email: true, username: true, avatarUrl: true },
        });

        if (mockUser) {
          return mockUser;
        }
      }

      // 2. REAL JWT AUTH: Extract Bearer token from auth payload or Authorization header
      const authHeader = client.handshake.headers?.authorization;
      const rawToken =
        (client.handshake.auth?.token as string) ||
        (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined);

      if (!rawToken) {
        return null;
      }

      // Verify JWT cryptographic signature using JWT_SECRET from .env
      const secret = this.configService.get<string>('JWT_SECRET');
      const decoded = await this.jwtService.verifyAsync<{ sub?: string; id?: string }>(
        rawToken,
        { secret },
      );

      const userId = decoded.sub || decoded.id;
      if (!userId) {
        return null;
      }

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, username: true, avatarUrl: true },
      });

      return user;
    } catch (error) {
      this.logger.warn(`WebSocket handshake authentication failed: ${(error as Error).message}`);
      return null;
    }
  }
}