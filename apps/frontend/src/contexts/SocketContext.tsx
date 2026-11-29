import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Socket } from 'socket.io-client';
import { getChatSocket } from '@/lib/socket';
import { useAuth } from '@/hooks/useAuth';
import { notificationService } from '@/features/global/notifications/services/notification.service';
import type { AppNotification } from '@/features/global/notifications/types/notification.types';

interface PresenceUpdatePayload {
  userId: string;
  status: 'online' | 'offline' | 'ONLINE' | 'OFFLINE';
}

interface OnlineUsersListPayload {
  onlineUserIds?: string[];
}

export interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: Set<string>;
  notifications: AppNotification[];
  unreadCount: number;
  lastSocketError: string | null;
  checkOnlineUsers: (userIdsToCheck: string[]) => void;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  clearSocketError: () => void;
}

export const SocketContext = createContext<SocketContextValue | undefined>(
  undefined,
);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [lastSocketError, setLastSocketError] = useState<string | null>(null);

  const refreshNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      const unread = await notificationService.getUnread();
      setNotifications(unread);
    } catch (err) {
      console.error('Failed to fetch unread notifications:', err);
    }
  }, [user?.id]);

  const markNotificationAsRead = useCallback(async (notificationId: string) => {
    if (!notificationId || notificationId === 'undefined') return;
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    try {
      await notificationService.markAsRead(notificationId);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  const checkOnlineUsers = useCallback(
    (userIdsToCheck: string[]) => {
      if (!socket || !isConnected || userIdsToCheck.length === 0) return;
      socket.emit(
        'online_users_list',
        { userIdsToCheck },
        (response?: OnlineUsersListPayload) => {
          if (Array.isArray(response?.onlineUserIds)) {
            setOnlineUsers(new Set(response.onlineUserIds));
          }
        },
      );
    },
    [socket, isConnected],
  );

  const clearSocketError = useCallback(() => setLastSocketError(null), []);

  useEffect(() => {
    if (!user?.id) {
      setSocket(null);
      setIsConnected(false);
      setOnlineUsers(new Set());
      setNotifications([]);
      return;
    }

    const activeSocket = getChatSocket();
    setSocket(activeSocket);

    const handleConnect = () => {
      setIsConnected(true);
      void refreshNotifications();
      window.dispatchEvent(new Event('defendsoc:friends-updated'));
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleConnectError = (err: Error) => {
      setIsConnected(false);
      setLastSocketError(err.message || 'WebSocket connection failed.');
    };

    const handleOnlineUsersList = (payload: OnlineUsersListPayload) => {
      if (Array.isArray(payload?.onlineUserIds)) {
        setOnlineUsers(new Set(payload.onlineUserIds));
      }
    };

    const handlePresenceUpdate = (payload: PresenceUpdatePayload) => {
      if (!payload?.userId) return;
      const normalized = payload.status.toLowerCase();
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (normalized === 'online') {
          next.add(payload.userId);
        } else {
          next.delete(payload.userId);
        }
        return next;
      });
    };

    const handleIncomingNotification = (incoming: AppNotification) => {
      const normalized: AppNotification = {
        ...incoming,
        createdAt: incoming.createdAt ?? new Date().toISOString(),
      };

      setNotifications((prev) => {
        if (normalized.id && prev.some((n) => n.id === normalized.id)) {
          return prev;
        }
        return [normalized, ...prev];
      });

      if (!normalized.id) {
        void refreshNotifications();
      }

      if (
        normalized.type === 'FRIEND_REQUEST' ||
        normalized.type === 'FRIEND_REQUEST_ACCEPTED'
      ) {
        window.dispatchEvent(new Event('defendsoc:friends-updated'));
      }
    };

    const handleNotificationRemoved = (payload: {
      type: string;
      senderUsername?: string;
      senderId?: string;
    }) => {
      setNotifications((prev) =>
        prev.filter((n) => {
          if (n.type !== payload.type) return true;
          if (payload.senderId && n.senderId === payload.senderId) return false;
          if (
            payload.senderUsername &&
            n.title?.toLowerCase().includes(payload.senderUsername.toLowerCase())
          ) {
            return false;
          }
          return true;
        }),
      );
    };

    const handleFriendshipSync = (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('defendsoc:friends-updated', { detail: payload }),
      );
    };

    const handleWsError = (payload: { message?: string }) => {
      setLastSocketError(payload?.message || 'Real-time action rejected.');
    };

    activeSocket.on('connect', handleConnect);
    activeSocket.on('disconnect', handleDisconnect);
    activeSocket.on('connect_error', handleConnectError);
    activeSocket.on('online_users_list', handleOnlineUsersList);
    activeSocket.on('presence.update', handlePresenceUpdate);
    activeSocket.on('notification.new', handleIncomingNotification);
    activeSocket.on('new.notification', handleIncomingNotification);
    activeSocket.on('alert.new', handleIncomingNotification);
    activeSocket.on('notification.removed', handleNotificationRemoved);
    activeSocket.on('friendship.changed', handleFriendshipSync);
    activeSocket.on('friendship.removed', handleFriendshipSync);
    activeSocket.on('new.error', handleWsError);

    if (!activeSocket.connected) {
      activeSocket.connect();
    } else {
      handleConnect();
    }

    return () => {
      activeSocket.off('connect', handleConnect);
      activeSocket.off('disconnect', handleDisconnect);
      activeSocket.off('connect_error', handleConnectError);
      activeSocket.off('online_users_list', handleOnlineUsersList);
      activeSocket.off('presence.update', handlePresenceUpdate);
      activeSocket.off('notification.new', handleIncomingNotification);
      activeSocket.off('new.notification', handleIncomingNotification);
      activeSocket.off('alert.new', handleIncomingNotification);
      activeSocket.off('notification.removed', handleNotificationRemoved);
      activeSocket.off('friendship.changed', handleFriendshipSync);
      activeSocket.off('friendship.removed', handleFriendshipSync);
      activeSocket.off('new.error', handleWsError);
      activeSocket.disconnect();
    };
  }, [user?.id, refreshNotifications]);

  const value = useMemo<SocketContextValue>(
    () => ({
      socket,
      isConnected,
      onlineUsers,
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
      lastSocketError,
      checkOnlineUsers,
      markNotificationAsRead,
      refreshNotifications,
      clearSocketError,
    }),
    [
      socket,
      isConnected,
      onlineUsers,
      notifications,
      lastSocketError,
      checkOnlineUsers,
      markNotificationAsRead,
      refreshNotifications,
      clearSocketError,
    ],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}