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

      // 1. Extract the JWT from the handshake (either from auth or headers)
      // Professional frontends send it in the 'auth' object, but we also check headers as a fallback.
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.split(' ')[1]; ``

      if (!token) {
        console.warn('❌ WebSocket connection rejected: No token provided');
        return next(new Error('Unauthorized: No token provided'));
      }

      // 2. Cryptographically verify the token!
      const decodedPayload = jwtService.verify(token, {
        secret: process.env.JWT_SECRET
      });

      // 3. Extract the ID from the payload (JWTs usually store the user ID in 'sub' or 'id')
      const actualUserId = decodedPayload.sub || decodedPayload.id || decodedPayload.userId;

      if (!actualUserId) {
        return next(new Error('Unauthorized: Malformed JWT payload'));
      }

      client.data.userId = actualUserId;

      console.log(`🛡️ JWT Verified: Authenticated socket as userId=${actualUserId}`);

      // 5. Let them in!
      next();

    } catch (error) {
      console.error('❌ WebSocket connection rejected: Invalid token', error);
      next(new Error('Unauthorized: Invalid or expired token'));
    }
  };
};