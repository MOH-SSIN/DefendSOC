import { io, type Socket } from 'socket.io-client';

let chatSocket: Socket | null = null;
let chatSocketOwnerId: string | null = null;
let chatSocketConsumers = 0;
let pendingDisconnect: ReturnType<typeof setTimeout> | null = null;
const chatSocketListeners = new Set<() => void>();

function notifyChatSocketChange(): void {
  chatSocketListeners.forEach((listener) => listener());
}

export function subscribeToChatSocket(listener: () => void): () => void {
  chatSocketListeners.add(listener);
  return () => {
    chatSocketListeners.delete(listener);
  };
}

export function getActiveChatSocket(userId: string): Socket | null {
  return chatSocketOwnerId === userId ? chatSocket : null;
}

function cancelPendingDisconnect(): void {
  if (pendingDisconnect === null) return;
  clearTimeout(pendingDisconnect);
  pendingDisconnect = null;
}

function getChatSocket(): Socket {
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
    chatSocket.on('connect', notifyChatSocketChange);
    chatSocket.on('disconnect', notifyChatSocketChange);
  }

  return chatSocket;
}

export function acquireChatSocket(userId: string): Socket {
  const socket = getChatSocket();
  cancelPendingDisconnect();

  // A Socket.IO connection is authenticated during its handshake. Never reuse
  // a connection that was opened for a different signed-in user.
  if (chatSocketOwnerId && chatSocketOwnerId !== userId) {
    chatSocketConsumers = 0;
    socket.disconnect();
  }

  chatSocketOwnerId = userId;
  chatSocketConsumers += 1;
  notifyChatSocketChange();
  return socket;
}

export function releaseChatSocket(socket: Socket, userId: string): void {
  if (socket !== chatSocket || chatSocketOwnerId !== userId) return;

  chatSocketConsumers = Math.max(0, chatSocketConsumers - 1);
  if (chatSocketConsumers > 0 || pendingDisconnect !== null) return;

  // React Strict Mode immediately runs setup -> cleanup -> setup in
  // development. Deferring one task lets the second setup retain the same
  // connection, while a real unmount/logout still closes it promptly.
  pendingDisconnect = setTimeout(() => {
    pendingDisconnect = null;

    if (
      socket === chatSocket &&
      chatSocketOwnerId === userId &&
      chatSocketConsumers === 0
    ) {
      chatSocketOwnerId = null;
      socket.disconnect();
      notifyChatSocketChange();
    }
  }, 0);
}
