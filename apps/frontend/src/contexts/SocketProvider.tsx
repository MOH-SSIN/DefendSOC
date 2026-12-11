import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { acquireChatSocket, getActiveChatSocket, releaseChatSocket, subscribeToChatSocket } from '@/lib/socket';
import { NOTIFICATION_HISTORY_UPDATED_EVENT, notificationService } from '@/features/global/notifications/services/notification.service';
import type { AppNotification } from '@/features/global/notifications/types/notification.types';
import { SocketContext, type NotificationPanel } from './SocketContext';

interface PresenceUpdatePayload {
  userId: string;
  status: 'ONLINE' | 'OFFLINE' | 'online' | 'offline';
}

interface OnlineUsersListPayload {
  onlineUserIds?: string[];
  onlineIds?: string[];
}

interface NotificationState {
  notifications: AppNotification[];
  acknowledgedBadgeIds: ReadonlySet<string>;
  openPanel: NotificationPanel | null;
}

interface NotificationRefresh {
  controller: AbortController;
  updates: Array<(notifications: AppNotification[]) => AppNotification[]>;
}

const initialNotificationState: NotificationState = {
  notifications: [],
  acknowledgedBadgeIds: new Set(),
  openPanel: null,
};

function updateNotificationState(
  state: NotificationState,
  notifications: AppNotification[],
  openPanel = state.openPanel,
): NotificationState {
  if (state.notifications === notifications && state.openPanel === openPanel) return state;

  return {
    notifications,
    openPanel,
    acknowledgedBadgeIds: openPanel
      ? new Set([...state.acknowledgedBadgeIds, ...notifications.map(({ id }) => id)])
      : state.acknowledgedBadgeIds,
  };
}

export function SocketProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const socket = useSyncExternalStore(subscribeToChatSocket, () => getActiveChatSocket(userId));
  const isConnected = useSyncExternalStore(
    subscribeToChatSocket,
    () => getActiveChatSocket(userId)?.connected ?? false,
  );
  const [notificationState, setNotificationState] = useState(initialNotificationState);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const pendingReads = useRef(new Map<string, Promise<boolean>>());
  const queuedReads = useRef(new Map<string, (marked: boolean) => void>());
  const activeNotificationRefresh = useRef<NotificationRefresh | null>(null);

  const setNotifications = useCallback((update: SetStateAction<AppNotification[]>) => {
    if (typeof update === 'function') activeNotificationRefresh.current?.updates.push(update);
    setNotificationState((state) => updateNotificationState(
      state,
      typeof update === 'function' ? update(state.notifications) : update,
    ));
  }, []);

  const setNotificationPanelOpen = useCallback((panel: NotificationPanel, isOpen: boolean) => {
    setNotificationState((state) => {
      if (!isOpen && state.openPanel !== panel) return state;
      return updateNotificationState(state, state.notifications, isOpen ? panel : null);
    });
  }, []);

  const refreshNotifications = useCallback(async () => {
    activeNotificationRefresh.current?.controller.abort();
    const refresh: NotificationRefresh = { controller: new AbortController(), updates: [] };
    activeNotificationRefresh.current = refresh;
    try {
      const list = await notificationService.getUnread(refresh.controller.signal);
      if (refresh.controller.signal.aborted) return false;
      // Keep socket updates and local removals that arrived while loading the snapshot.
      setNotifications(refresh.updates.reduce((current, update) => update(current), list));
      return true;
    } catch (err) {
      if (!refresh.controller.signal.aborted) {
        console.error('Failed to hydrate unread notifications:', err);
      }
      return false;
    } finally {
      if (activeNotificationRefresh.current === refresh) activeNotificationRefresh.current = null;
    }
  }, [setNotifications]);

  useEffect(() => {
    const refresh = () => void refreshNotifications();
    window.addEventListener(NOTIFICATION_HISTORY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(NOTIFICATION_HISTORY_UPDATED_EVENT, refresh);
  }, [refreshNotifications]);

  const markNotificationAsRead = useCallback(
    async (id: string) => {
      if (!id || id === 'undefined') return false;

      if (id.startsWith('temp-')) {
        await refreshNotifications();
        return false;
      }

      const pending = pendingReads.current;
      const existingRead = pending.get(id);
      if (existingRead) return existingRead;

      const queue = queuedReads.current;
      const read = new Promise<boolean>((resolve) => queue.set(id, resolve));
      pending.set(id, read);

      // Group reads issued together by a notification group or a conversation.
      if (queue.size === 1) {
        queueMicrotask(async () => {
          const batch = new Map(queue);
          queue.clear();
          const markedIds = new Set(await notificationService.markAsRead([...batch.keys()]));
          if (markedIds.size > 0) {
            setNotifications((items) => items.filter((item) => !markedIds.has(item.id)));
          }
          for (const [notificationId, resolve] of batch) {
            pending.delete(notificationId);
            resolve(markedIds.has(notificationId));
          }
        });
      }

      return read;
    },
    [refreshNotifications, setNotifications],
  );

  useEffect(() => {
    const handleNotificationDismissed = (event: Event) => {
      const ids = (event as CustomEvent<{ ids?: string[] }>).detail?.ids;
      if (!Array.isArray(ids) || ids.length === 0) return;

      const dismissedIds = new Set(ids);
      setNotifications((prev) => prev.filter((item) => !dismissedIds.has(item.id)));
    };

    window.addEventListener(
      'defendsoc:notification-dismissed',
      handleNotificationDismissed,
    );
    return () => {
      window.removeEventListener(
        'defendsoc:notification-dismissed',
        handleNotificationDismissed,
      );
    };
  }, [setNotifications]);

  const checkOnlineUsers = useCallback(
    (userIds: string[]) => {
      if (!socket || userIds.length === 0) return;

      const applyOnlineList = (response?: OnlineUsersListPayload | string[]) => {
        if (!response) return;
        const ids = Array.isArray(response)
          ? response
          : (response.onlineUserIds ?? response.onlineIds ?? []);
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          userIds.forEach((id) => next.delete(id));
          ids.forEach((id) => next.add(id));
          return next;
        });
      };

      socket.emit(
        'get_online_users',
        { userIdsToCheck: userIds },
        applyOnlineList,
      );
    },
    [socket],
  );

  useEffect(() => {
    const activeSocket = acquireChatSocket(userId);

    const handleConnect = () => {
      setOnlineUsers((prev) => new Set(prev).add(userId));
      void refreshNotifications();
      window.dispatchEvent(new Event('defendsoc:friends-updated'));
    };

    const handleIncomingNotification = (
      raw: AppNotification | { notification: AppNotification },
    ) => {
      const incoming =
        raw && typeof raw === 'object' && 'notification' in raw
          ? raw.notification
          : raw;

      if (!incoming) return;

      window.dispatchEvent(new CustomEvent('defendsoc:notifications-updated'));

      const hasServerId = Boolean(incoming.id);
      const normalized: AppNotification = {
        ...incoming,
        id:
          incoming.id ||
          `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: incoming.createdAt || new Date().toISOString(),
        isRead: false,
      };

      setNotifications((prev) => {
        if (hasServerId && prev.some((n) => n.id === normalized.id)) {
          return prev;
        }
        return [normalized, ...prev];
      });

      if (normalized.type === 'FRIEND_REQUEST') {
        window.dispatchEvent(new CustomEvent('defendsoc:friends-updated'));
      }

      if (normalized.type === 'WORKSPACE_INVITE_RESPONSE') {
        window.dispatchEvent(new CustomEvent('defendsoc:invitations-updated'));
      }

      if (normalized.type === 'WORKSPACE_INVITE') {
        window.dispatchEvent(new CustomEvent('defendsoc:invitations-updated'));
      }

      if (!hasServerId) {
        void refreshNotifications();
      }
    };

    const handleNotificationRemoved = (payload: {
      type: string;
      senderId?: string;
      senderUsername?: string;
      referenceId?: string;
    }) => {
      const usernameLower = payload.senderUsername?.toLowerCase();

      setNotifications((prev) =>
        prev.filter((n) => {
          if (n.type !== payload.type) return true;

          const matchesSenderId =
            Boolean(payload.senderId) &&
            (n.senderId === payload.senderId ||
              n.sender?.id === payload.senderId ||
              n.referenceId === payload.senderId);

          const matchesUsername =
            Boolean(usernameLower) &&
            (n.title?.toLowerCase().includes(usernameLower ?? '') ||
              n.message?.toLowerCase().includes(usernameLower ?? ''));

          const matchesReferenceId =
            Boolean(payload.referenceId) &&
            (n.invitationId === payload.referenceId ||
              n.referenceId === payload.referenceId);

          return !(
            matchesSenderId ||
            matchesUsername ||
            matchesReferenceId
          );
        }),
      );
    };

    const handleNotificationHistoryUpdated = () => {
      window.dispatchEvent(new Event(NOTIFICATION_HISTORY_UPDATED_EVENT));
    };

    const handleFriendshipSync = (payload: {
      friendshipId?: string;
      channelId?: string | null;
      status?: string;
      action?: string;
    }) => {
      window.dispatchEvent(
        new CustomEvent('defendsoc:friends-updated', { detail: payload }),
      );
    };

    const handleWorkspaceMemberSync = (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('defendsoc:workspace-members-updated', {
          detail: payload,
        }),
      );
      window.dispatchEvent(
        new CustomEvent('defendsoc:workspaces-updated', {
          detail: payload,
        }),
      );
    };

    const handleWorkspaceInvitationSync = (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('defendsoc:invitations-updated', {
          detail: payload,
        }),
      );
    };

    const handleOnlineUsersList = (
      payload: OnlineUsersListPayload | string[],
    ) => {
      const ids = Array.isArray(payload)
        ? payload
        : (payload?.onlineUserIds ?? payload?.onlineIds ?? []);
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });
    };

    const handlePresenceUpdate = (payload: PresenceUpdatePayload) => {
      if (!payload?.userId || !payload?.status) return;
      const isOnline = payload.status.toUpperCase() === 'ONLINE';
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) {
          next.add(payload.userId);
        } else {
          next.delete(payload.userId);
        }
        return next;
      });
    };

    const handleDmIncoming = (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('defendsoc:dm-incoming', { detail: payload }),
      );
    };

    activeSocket.on('connect', handleConnect);
    activeSocket.on('notification.new', handleIncomingNotification);
    activeSocket.on('notification.removed', handleNotificationRemoved);
    activeSocket.on('notification.history.updated', handleNotificationHistoryUpdated);
    activeSocket.on('friendship.changed', handleFriendshipSync);
    activeSocket.on('friendship.removed', handleFriendshipSync);
    activeSocket.on('workspace_member.updated', handleWorkspaceMemberSync);
    activeSocket.on(
      'workspace_invitation.updated',
      handleWorkspaceInvitationSync,
    );
    activeSocket.on('online_users_list', handleOnlineUsersList);
    activeSocket.on('presence.update', handlePresenceUpdate);
    activeSocket.on('dm.incoming', handleDmIncoming);

    if (!activeSocket.connected) {
      activeSocket.connect();
    } else {
      handleConnect();
    }

    return () => {
      activeSocket.off('connect', handleConnect);
      activeSocket.off('notification.new', handleIncomingNotification);
      activeSocket.off('notification.removed', handleNotificationRemoved);
      activeSocket.off('notification.history.updated', handleNotificationHistoryUpdated);
      activeSocket.off('friendship.changed', handleFriendshipSync);
      activeSocket.off('friendship.removed', handleFriendshipSync);
      activeSocket.off('workspace_member.updated', handleWorkspaceMemberSync);
      activeSocket.off(
        'workspace_invitation.updated',
        handleWorkspaceInvitationSync,
      );
      activeSocket.off('online_users_list', handleOnlineUsersList);
      activeSocket.off('presence.update', handlePresenceUpdate);
      activeSocket.off('dm.incoming', handleDmIncoming);
      activeNotificationRefresh.current?.controller.abort();
      releaseChatSocket(activeSocket, userId);
    };
  }, [userId, refreshNotifications, setNotifications]);

  const value = useMemo(
    () => ({
      socket,
      isConnected,
      notifications: notificationState.notifications,
      unreadCount: notificationState.notifications.length,
      notificationBadgeCount: notificationState.notifications.filter(
        ({ id }) => !notificationState.acknowledgedBadgeIds.has(id),
      ).length,
      openNotificationPanel: notificationState.openPanel,
      setNotificationPanelOpen,
      onlineUsers,
      checkOnlineUsers,
      markNotificationAsRead,
      refreshNotifications,
    }),
    [
      socket,
      isConnected,
      notificationState,
      setNotificationPanelOpen,
      onlineUsers,
      checkOnlineUsers,
      markNotificationAsRead,
      refreshNotifications,
    ],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}
