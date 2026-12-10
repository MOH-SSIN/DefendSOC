import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Hash,
  Loader2,
  MessageSquare,
  ShieldAlert,
  Trash2,
  UserRoundCheck,
  UserRoundPlus,
  X,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { useSocket } from '@/hooks/useSocket';
import { getWorkspaces } from '@/features/global/workspaces/services/workspace.service';
import type { Workspace } from '@/features/global/workspaces/types/workspace.types';
import { NOTIFICATION_HISTORY_UPDATED_EVENT, notificationService } from '../services/notification.service';
import type { AppNotification } from '../types/notification.types';
import { useNotificationWorkspaceNames } from '../hooks/useNotificationWorkspaceNames';
import { useNotificationClock } from '../hooks/useNotificationClock';
import {
  extractSenderUsernameFromNotification,
  groupNotifications,
  type GroupedNotification,
} from '../utils/groupNotifications';
import { formatNotificationTime } from '../utils/formatNotificationTime';

function getSenderName(notification: AppNotification): string | null {
  if (notification.sender?.username) return notification.sender.username;
  const title = notification.title ?? '';
  const match = title.match(/(?:friend request from|accepted by|removed by|direct message from|new message from)\s+(.+)$/i);
  return match?.[1]?.trim() ?? extractSenderUsernameFromNotification(notification);
}

function getWorkspaceName(notification: AppNotification): string | null {
  const message = notification.message ?? '';
  return message.match(/^In (.+?),/i)?.[1]
    ?? message.match(/workspace\s+(.+?)\.?$/i)?.[1]
    ?? null;
}

async function findWorkspace(
  notification: AppNotification,
): Promise<Workspace | undefined> {
  try {
    const { workspaces } = await getWorkspaces();
    if (notification.workspaceId) {
      const byId = workspaces.find(({ id }) => id === notification.workspaceId);
      if (byId) return byId;
    }
    const name = getWorkspaceName(notification)?.trim().toLowerCase();
    return name
      ? workspaces.find(({ name: workspaceName }) => workspaceName.trim().toLowerCase() === name)
      : undefined;
  } catch {
    return undefined;
  }
}

async function routeForNotification(notification: AppNotification): Promise<string> {
  if (notification.link) return notification.link;
  const senderName = getSenderName(notification);
  const senderId = notification.senderId ?? notification.sender?.id;
  const senderQuery = senderId
    ? `memberId=${encodeURIComponent(senderId)}`
    : senderName
      ? `memberUsername=${encodeURIComponent(senderName)}`
      : '';

  if (notification.type === 'FRIEND_REQUEST') return '/friends-dms?tab=pending';
  if (notification.type === 'WORKSPACE_CHANNEL_CREATED') {
    const workspace = await findWorkspace(notification);
    if (!workspace) return '/workspaces';
    const params = new URLSearchParams();
    if (notification.referenceId) params.set('channelId', notification.referenceId);
    const path = `/workspaces/${encodeURIComponent(workspace.slug)}/soc-chat`;
    const query = params.toString();
    return query ? `${path}?${query}` : path;
  }
  if (notification.type === 'FRIEND_ACCEPTED') {
    const params = new URLSearchParams();
    if (senderId) params.set('friendId', senderId);
    else if (senderName) params.set('friendUsername', senderName);
    return params.size ? `/friends-dms?${params}` : '/friends-dms';
  }
  if (notification.type === 'CHAT_MENTION' && !notification.workspaceId) {
    const params = new URLSearchParams();
    if (senderId) params.set('friendId', senderId);
    else if (senderName) params.set('friendUsername', senderName);
    return params.size ? `/friends-dms?${params}` : '/friends-dms';
  }
  if (notification.type === 'WORKSPACE_INVITE') return '/invitations';
  if (notification.type === 'SOC_ALERT') {
    const workspace = await findWorkspace(notification);
    return workspace ? `/workspaces/${encodeURIComponent(workspace.slug)}/alerts` : '/workspaces';
  }
  if (notification.type === 'WORKSPACE_MEMBER_REMOVED') return '/workspaces';
  if (notification.type === 'WORKSPACE_MEMBER_UPDATED') {
    const workspace = await findWorkspace(notification);
    return workspace ? `/workspaces/${encodeURIComponent(workspace.slug)}/members` : '/workspaces';
  }
  if (notification.type === 'WORKSPACE_INVITE_RESPONSE') {
    const accepted = notification.title?.trim().toLowerCase() === 'invitation accepted';
    if (!accepted) return '/workspaces';
    const workspace = await findWorkspace(notification);
    return workspace ? `/workspaces/${encodeURIComponent(workspace.slug)}/members` : '/workspaces';
  }
  if (notification.type === 'CHAT_MENTION') {
    const workspace = await findWorkspace(notification);
    if (!workspace) return '/workspaces';
    return `/workspaces/${encodeURIComponent(workspace.slug)}/soc-chat${senderQuery ? `?${senderQuery}` : ''}`;
  }
  return '/workspaces';
}

function NotificationIcon({ type }: { type: AppNotification['type'] }) {
  if (type === 'FRIEND_ACCEPTED') {
    return <UserRoundCheck className="size-4" aria-hidden="true" />;
  }

  const Icon = type === 'SOC_ALERT'
    ? ShieldAlert
    : type === 'WORKSPACE_CHANNEL_CREATED'
      ? Hash
      : type === 'CHAT_MENTION'
        ? MessageSquare
        : type.startsWith('WORKSPACE_')
          ? Building2
          : type.startsWith('FRIEND_')
            ? UserRoundPlus
            : Bell;
  return <Icon className="size-4" aria-hidden="true" />;
}

function NotificationFeedPage({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { markNotificationAsRead } = useSocket();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const activeLoad = useRef<AbortController | null>(null);
  const deleteAllButton = useRef<HTMLButtonElement>(null);
  const workspaceNamesById = useNotificationWorkspaceNames();
  const now = useNotificationClock();

  const loadNotifications = useCallback(() => {
    activeLoad.current?.abort();
    const controller = new AbortController();
    activeLoad.current = controller;
    void notificationService.getAll(controller.signal).then(
      (items) => {
        if (controller.signal.aborted) return;
        setNotifications(items);
        setError('');
      },
      (err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Could not load notifications.');
      },
    ).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false);
      if (activeLoad.current === controller) activeLoad.current = null;
    });
  }, []);

  useEffect(() => {
    window.addEventListener('defendsoc:notifications-updated', loadNotifications);
    window.addEventListener(NOTIFICATION_HISTORY_UPDATED_EVENT, loadNotifications);
    loadNotifications();
    return () => {
      activeLoad.current?.abort();
      window.removeEventListener('defendsoc:notifications-updated', loadNotifications);
      window.removeEventListener(NOTIFICATION_HISTORY_UPDATED_EVENT, loadNotifications);
    };
  }, [loadNotifications]);

  const groupedNotifications = useMemo(
    () => groupNotifications(notifications),
    [notifications],
  );

  async function handleDelete(notification?: GroupedNotification) {
    if (deleting) return;
    setDeleting(notification?.id ?? 'all');
    try {
      if (notification) {
        await notificationService.deleteByIds(notification.groupedIds);
      } else {
        await notificationService.deleteAll();
        setConfirmDeleteAll(false);
        showToast.success('All notifications deleted.');
      }

      const deletedIds = new Set(notification?.groupedIds ?? notifications.map(({ id }) => id));
      setNotifications((current) => current.filter(({ id }) => !deletedIds.has(id)));
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Could not delete notifications.', 'notifications-delete');
    } finally {
      // Refresh after errors too so a partly deleted group reflects the database.
      window.dispatchEvent(new Event(NOTIFICATION_HISTORY_UPDATED_EVENT));
      setDeleting(null);
    }
  }

  const handleOpen = async (notification: GroupedNotification) => {
    const unreadNotificationIds = new Set(
      notifications.filter((item) => !item.isRead).map((item) => item.id),
    );
    const unreadIds = notification.groupedIds.filter((id) => unreadNotificationIds.has(id));

    if (unreadIds.length > 0) {
      const results = await Promise.all(unreadIds.map(async (id) => ({
        id,
        marked: await markNotificationAsRead(id),
      })));
      const markedIds = new Set(results.filter(({ marked }) => marked).map(({ id }) => id));

      if (markedIds.size > 0) {
        setNotifications((current) => current.map((item) => (
          markedIds.has(item.id) ? { ...item, isRead: true } : item
        )));
      }
    }

    const path = await routeForNotification(notification);
    navigate(path);
    onClose();
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="shrink-0 space-y-3 border-b border-border px-4 py-4 sm:px-7 sm:py-6">
        <div className="flex items-start gap-2.5 sm:gap-3.5">
          <div className="hidden size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[0.08] text-primary sm:flex">
            <Bell className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-bold leading-tight tracking-tight text-text sm:text-[26px]">
              All Notifications
            </h1>
            <p className="mt-1.5 hidden text-xs text-text-muted sm:block">
              Messages are grouped by sender and conversation.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              ref={deleteAllButton}
              variant="danger"
              disabled={isLoading || Boolean(error) || notifications.length === 0 || deleting !== null}
              aria-expanded={confirmDeleteAll}
              aria-controls={confirmDeleteAll ? 'notification-delete-all-confirmation' : undefined}
              aria-label="Delete all notifications"
              title="Delete all notifications"
              onClick={() => setConfirmDeleteAll((open) => !open)}
              className="w-9 px-0 sm:w-auto sm:px-3"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Delete all</span>
            </Button>
            <Button variant="secondary" aria-label="Close notifications panel" onClick={onClose} className="w-9 px-0">
              <X size={17} aria-hidden="true" />
            </Button>
          </div>
        </div>
        {confirmDeleteAll && (
          <div id="notification-delete-all-confirmation" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
            <div>
              <h2 className="text-sm font-semibold text-text">Delete all notifications?</h2>
              <p className="mt-0.5 text-xs text-text-muted">This permanently clears your read and unread notifications.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                autoFocus
                variant="secondary"
                disabled={deleting !== null}
                onClick={() => {
                  setConfirmDeleteAll(false);
                  deleteAllButton.current?.focus();
                }}
              >
                Cancel
              </Button>
              <Button variant="danger" disabled={deleting !== null} onClick={() => void handleDelete()}>
                {deleting === 'all' ? 'Deleting…' : 'Delete all'}
              </Button>
            </div>
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6">
        {isLoading ? (
          <div role="status" className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm text-text-muted">
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
            Loading notifications…
          </div>
        ) : error ? (
          <div className="space-y-3 rounded-2xl border border-danger/20 bg-card px-5 py-12 text-center">
            <p className="text-sm text-danger-text">{error}</p>
            <Button variant="secondary" onClick={() => {
              setIsLoading(true);
              setError('');
              loadNotifications();
            }}>Try again</Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card/40 px-5 py-16 text-center text-text-muted">
            <Bell className="mx-auto mb-3 size-6 text-text-muted/70" aria-hidden="true" />
            <h2 className="mb-1 text-base font-semibold text-text">You’re all caught up</h2>
            <p className="text-sm">New messages and workspace updates will appear here.</p>
          </div>
        ) : (
          <ul aria-label="All notifications" className="grid gap-2.5">
            {groupedNotifications.map((notification) => {
              const unread = notification.unreadCount > 0;
              const senderName = getSenderName(notification);
              const conversationLabel = notification.workspaceId
                ? workspaceNamesById[notification.workspaceId] ?? 'Workspace chat'
                : 'Friends & DMs';
              const heading = notification.type === 'CHAT_MENTION'
                ? `${senderName ? `Direct message from ${senderName}` : 'Direct message'} · ${conversationLabel}`
                : notification.title || notification.type.replaceAll('_', ' ');
              return (
                <li
                  key={notification.id}
                  className={`flex items-center rounded-xl border border-l-[3px] pr-2.5 transition-colors sm:pr-3 ${
                    unread
                      ? 'border-primary/20 border-l-primary bg-primary/[0.06] hover:bg-primary/[0.1]'
                      : 'border-border border-l-transparent bg-card/65 hover:bg-card'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleOpen(notification)}
                    disabled={deleting === 'all' || deleting === notification.id}
                    className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-lg py-3 pl-3 pr-2 text-left focus-visible:outline-2 focus-visible:outline-primary sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-3.5 sm:pl-4"
                  >
                    <span className={`row-span-2 grid size-9 place-items-center self-start rounded-lg sm:row-span-1 sm:self-center ${
                      unread ? 'bg-primary/12 text-primary' : 'bg-white/5 text-text-muted'
                    }`}>
                      <NotificationIcon type={notification.type} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className={`truncate text-sm ${unread ? 'font-semibold text-text' : 'font-medium text-text-muted'}`}>
                        {heading}
                      </span>
                      <span className="line-clamp-1 text-xs leading-5 font-normal text-text-muted">
                        {notification.message}
                      </span>
                    </span>
                    <span className="col-start-2 flex items-center gap-2 sm:col-start-auto sm:justify-end">
                      {notification.type === 'CHAT_MENTION' && notification.count > 1 && (
                        <span
                          aria-label={unread
                            ? `${notification.count} messages in this conversation, ${notification.unreadCount} unread`
                            : `${notification.count} messages in this conversation`}
                          className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-primary/25 bg-primary/[0.08] px-1.5 font-mono text-[10px] leading-none font-semibold tabular-nums text-primary"
                        >
                          {notification.count > 99 ? '99+' : notification.count}
                        </span>
                      )}
                      <time
                        dateTime={notification.createdAt}
                        title={new Date(notification.createdAt).toLocaleString('en-GB')}
                        className="whitespace-nowrap text-xs tabular-nums text-text-muted"
                      >
                        {formatNotificationTime(notification.createdAt, now)}
                      </time>
                    </span>
                  </button>
                  <button
                    type="button"
                    title={notification.count > 1 ? 'Delete this notification group' : 'Delete notification'}
                    aria-label={`Delete ${notification.count > 1 ? 'notification group' : 'notification'}: ${heading}`}
                    disabled={deleting !== null || confirmDeleteAll}
                    onClick={() => void handleDelete(notification)}
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-text-muted transition-colors enabled:hover:bg-danger/10 enabled:hover:text-danger-text focus-visible:outline-2 focus-visible:outline-danger-text disabled:opacity-50"
                  >
                    {deleting === notification.id
                      ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />
                      : <Trash2 size={16} aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default NotificationFeedPage;
