import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

export type SocketMiddleware = (client: Socket, next: (err?: Error) => void) => void;

export const createWsJwtMiddleware = (jwtService: JwtService): SocketMiddleware => {
  return (client: Socket, next) => {
    try {
      // 1. DEV BYPASS: Allows testing via Postman without waiting for the frontend
      const mockUserId = client.handshake.headers['x-mock-user-id'] as string;
      if (process.env.NODE_ENV !== 'production' && mockUserId) {
        client.data.userId = mockUserId;
        console.log(`⚠️ DEV MODE: Authenticated socket as mock userId=${mockUserId}`);
        return next();
      }

      // 2. EXTRACT TOKEN: Look in the auth payload first, then headers
      const authHeader = client.handshake.headers['authorization'] as string;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;

      if (!token) {
        console.warn('❌ WebSocket connection rejected: No token provided');
        return next(new Error('Unauthorized: No token provided'));
      }

      // 3. CRYPTOGRAPHIC VERIFICATION
      // The jwtService already knows your JWT_SECRET from your module configuration
      const decodedPayload = jwtService.verify(token);

      // Extract the ID (JWTs usually store the user ID in 'sub' or 'id')
      const actualUserId = decodedPayload.sub || decodedPayload.id || decodedPayload.userId;

      if (!actualUserId) {
        console.warn('❌ WebSocket connection rejected: Malformed JWT payload');
        return next(new Error('Unauthorized: Malformed JWT payload'));
      }

      // 4. ATTACH TO SOCKET STATE
      client.data.userId = actualUserId;
      console.log(`🛡️ JWT Verified: Authenticated socket for userId=${actualUserId}`);
      
      // 5. UPGRADE THE CONNECTION
      next();
    } catch (error) {
      console.error(`❌ WebSocket connection rejected: ${(error as Error).message}`);
      next(new Error('Unauthorized: Invalid or expired token'));
    }
  };
};