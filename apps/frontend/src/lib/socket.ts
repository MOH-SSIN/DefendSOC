import { io, type Socket } from 'socket.io-client';

let chatSocket: Socket | null = null;

export function getChatSocket(): Socket {
  if (!chatSocket) {
    // Connects via same-origin Nginx proxy (/socket.io -> backend-nest)
    // and passes the httpOnly JWT cookie automatically via withCredentials
    chatSocket = io('/chat', {
      path: '/socket.io',
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
    });
  }

  return chatSocket;
}