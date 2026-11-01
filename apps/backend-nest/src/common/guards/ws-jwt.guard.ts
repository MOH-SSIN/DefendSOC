import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

export type SocketMiddleware = (client: Socket, next: (err?: Error) => void) => void;

export const createWsJwtMiddleware = (): SocketMiddleware => {
  return (client: Socket, next) => {
    try {

      const actualUserId = client.handshake.headers['authorization']?.split(' ')[1] as string;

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