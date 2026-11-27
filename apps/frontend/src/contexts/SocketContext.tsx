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
    status: 'ONLINE' | 'OFFLINE';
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
    undefined
);

export function SocketProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [lastSocketError, setLastSocketError] = useState<string | null>(null);

    const refreshNotifications = useCallback(async () => {
        if (!user) return;
        try {
            const unread = await notificationService.getUnread();
            setNotifications(unread);
        } catch (err) {
            console.error('[Notifications] Failed to load unread alerts:', err);
        }
    }, [user]);

    const markNotificationAsRead = useCallback(async (notificationId: string) => {
        try {
            await notificationService.markAsRead(notificationId);
            setNotifications((prev) =>
                prev.filter((item) => item.id !== notificationId)
            );
        } catch (err) {
            console.error('[Notifications] Failed to mark as read:', err);
        }
    }, []);

    const checkOnlineUsers = useCallback(
        (userIdsToCheck: string[]) => {
            if (!socket || !isConnected || userIdsToCheck.length === 0) return;
            socket.emit('get_online_users', { userIdsToCheck });
        },
        [socket, isConnected]
    );

    const clearSocketError = useCallback(() => {
        setLastSocketError(null);
    }, []);

    useEffect(() => {
        if (!user) {
            setIsConnected(false);
            setOnlineUsers(new Set());
            setNotifications([]);

            return;
        }

        const activeSocket = getChatSocket();
        setSocket(activeSocket);

        // 1. Hydrate offline notifications from PostgreSQL
        void refreshNotifications();

        // 2. Register WebSocket Lifecycle & Global Listeners
        const handleConnect = () => {
            setIsConnected(true);
            setLastSocketError(null);
            setOnlineUsers((prev) => new Set(prev).add(user.id));
        };

        const handleDisconnect = () => {
            setIsConnected(false);
        };

        const handleConnectError = (err: Error) => {
            setIsConnected(false);
            setLastSocketError(err.message || 'Real-time connection interrupted');
        };

        const handleOnlineUsersList = (
            payload: OnlineUsersListPayload | string[]
        ) => {
            const ids = Array.isArray(payload)
                ? payload
                : payload.onlineUserIds ?? [];
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                ids.forEach((id) => next.add(id));
                return next;
            });
        };

        const handlePresenceUpdate = (payload: PresenceUpdatePayload) => {
            const normalized = payload.status.toUpperCase();
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                if (normalized === 'ONLINE') {
                    next.add(payload.userId);
                } else {
                    next.delete(payload.userId);
                }
                return next;
            });
        };

        const handleIncomingNotification = (incoming: AppNotification) => {
            setNotifications((prev) => {
                if (prev.some((n) => n.id === incoming.id)) return prev;
                return [incoming, ...prev];
            });

            if (
                incoming.type === 'FRIEND_REQUEST' ||
                incoming.type === 'FRIEND_REQUEST_ACCEPTED'
            ) {
                window.dispatchEvent(new Event('defendsoc:friends-updated'));
            }
        };

        const handleWsError = (payload: { message?: string } | string) => {
            const msg =
                typeof payload === 'string'
                    ? payload
                    : payload.message || 'WebSocket operation rejected';
            setLastSocketError(msg);
        };

        const handleNotificationRemoved = (payload: {
            type: string;
            senderUsername: string;
        }) => {
            setNotifications((prev) =>
                prev.filter(
                    (n) =>
                        !(
                            n.type === payload.type &&
                            n.title
                                ?.toLowerCase()
                                .includes(payload.senderUsername.toLowerCase())
                        )
                )
            );
        };

        const handleFriendshipRemoved = (payload: {
            friendshipId: string;
            status: string;
        }) => {
            window.dispatchEvent(
                new CustomEvent('defendsoc:friends-updated', { detail: payload })
            );
        };

        activeSocket.on('connect', handleConnect);
        activeSocket.on('disconnect', handleDisconnect);
        activeSocket.on('connect_error', handleConnectError);
        activeSocket.on('online_users_list', handleOnlineUsersList);
        activeSocket.on('presence.update', handlePresenceUpdate);
        activeSocket.on('new.notification', handleIncomingNotification);
        activeSocket.on('remove.notification', handleNotificationRemoved);
        activeSocket.on('friendship.removed', handleFriendshipRemoved);
        activeSocket.on('friendship.dispatch', handleIncomingNotification);
        activeSocket.on('alert.new', handleIncomingNotification);
        activeSocket.on('new.error', handleWsError);

        // 3. Open the authenticated handshake
        if (!activeSocket.connected) {
            activeSocket.connect();
        } else {
            handleConnect();
        }

        // 4. Clean up listeners and close socket on logout / unmount
        return () => {
            activeSocket.off('connect', handleConnect);
            activeSocket.off('disconnect', handleDisconnect);
            activeSocket.off('connect_error', handleConnectError);
            activeSocket.off('online_users_list', handleOnlineUsersList);
            activeSocket.off('presence.update', handlePresenceUpdate);
            activeSocket.off('new.notification', handleIncomingNotification);
            activeSocket.off('remove.notification', handleNotificationRemoved);
            activeSocket.off('friendship.removed', handleFriendshipRemoved);
            activeSocket.off('friendship.dispatch', handleIncomingNotification);
            activeSocket.off('alert.new', handleIncomingNotification);
            activeSocket.off('new.error', handleWsError);
            activeSocket.disconnect();
        };
    }, [user, refreshNotifications]);

    const value = useMemo<SocketContextValue>(
        () => ({
            socket,
            isConnected,
            onlineUsers,
            notifications,
            unreadCount: notifications.length,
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
        ]
    );

    return (
        <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
    );
}