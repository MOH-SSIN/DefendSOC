import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    email: string;
    username: string;
  };
}

export type SocketMiddleware = (client: Socket, next: (err?: Error) => void) => void;

export const createWsJwtMiddleware = (): SocketMiddleware => {
  return (client: Socket, next) => {
    
    // 1. Just grab a fake ID directly from the connection URL
    const fakeUserId = client.handshake.query?.userId as string;
    const fakeUsername = client.handshake.query?.username as string;

    if (!fakeUserId) {
      return next(new Error('Testing Mode: Please provide a ?userId=...'));
    }

    if (!fakeUsername) {
      return next(new Error('Testing Mode: Please provide a ?username=...'));
    }

    // 2. Staple this fake ID to the socket
    client.data.userId = fakeUserId;
    client.data.email = `${fakeUserId}@1337.ma`;
    client.data.username = fakeUsername;
    console.log(`🛡️ Testing Mode: Authenticated socket as userId=${fakeUserId}, username=${fakeUsername}`);
    // 3. Let them in!
    next();
  };
};