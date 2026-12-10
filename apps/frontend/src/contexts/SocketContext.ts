import { createContext } from 'react';
import type { Socket } from 'socket.io-client';
import type { AppNotification } from '@/features/global/notifications/types/notification.types';

export type NotificationPanel = 'bell' | 'drawer';

export interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  notificationBadgeCount: number;
  openNotificationPanel: NotificationPanel | null;
  setNotificationPanelOpen: (panel: NotificationPanel, isOpen: boolean) => void;
  onlineUsers: Set<string>;
  checkOnlineUsers: (userIds: string[]) => void;
  markNotificationAsRead: (id: string) => Promise<boolean>;
  refreshNotifications: () => Promise<boolean>;
}

export const SocketContext = createContext<SocketContextValue | null>(null);
