import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Hash,
  Loader2,
  MessageSquare,
  ShieldAlert,
  UserRoundPlus,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { useSocket } from '@/hooks/useSocket';
import { getWorkspaces } from '@/features/global/workspaces/services/workspace.service';
import type { Workspace } from '@/features/global/workspaces/types/workspace.types';
import { notificationService } from '../services/notification.service';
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
  return <Icon className="size-4" />;
}

function NotificationFeedPage({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  const { markNotificationAsRead } = useSocket();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const workspaceNamesById = useNotificationWorkspaceNames();
  const now = useNotificationClock();

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setNotifications(await notificationService.getAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const refresh = () => void loadNotifications();
    window.addEventListener('defendsoc:notifications-updated', refresh);
    return () => window.removeEventListener('defendsoc:notifications-updated', refresh);
  }, [loadNotifications]);

  const groupedNotifications = useMemo(
    () => groupNotifications(notifications),
    [notifications],
  );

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
    onNavigate?.();
  };

  return (
    <section className="mx-auto w-full max-w-[1040px] space-y-6">
      <header className="flex items-center gap-3.5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[0.08] text-primary">
          <Bell className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="font-bold leading-[1.2] tracking-[-0.02em] text-text sm:text-[26px]">
            All Notifications
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] text-text-muted">
            Messages are grouped by sender and conversation; other notifications stay separate.
          </p>
        </div>
      </header>

      {isLoading ? (
        <div role="status" className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm text-text-muted">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          Loading notifications…
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-2xl border border-danger/20 bg-card px-5 py-12 text-center">
          <p className="text-sm text-danger-text">{error}</p>
          <Button variant="secondary" onClick={() => void loadNotifications()}>Try again</Button>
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
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => void handleOpen(notification)}
                  className={`group flex w-full items-start gap-3.5 rounded-xl border border-l-[3px] px-3.5 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:items-center sm:px-4 ${
                    unread
                      ? 'border-primary/20 border-l-primary bg-primary/[0.06] hover:bg-primary/[0.1]'
                      : 'border-border border-l-transparent bg-card/65 hover:bg-card'
                  }`}
                >
                  <span className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border sm:mt-0 ${
                    unread ? 'border-primary/25 bg-primary/[0.08] text-primary' : 'border-border bg-page/70 text-text-muted'
                  }`}>
                    <NotificationIcon type={notification.type} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className={`min-w-0 flex-1 truncate text-sm ${unread ? 'font-semibold text-text' : 'font-medium text-text-muted'}`}>
                        {heading}
                      </span>
                      <span className="ml-auto inline-flex shrink-0 items-center gap-2">
                        <time
                          dateTime={notification.createdAt}
                          title={formatNotificationTime(notification.createdAt, now)}
                          className="inline-flex min-h-6 min-w-[4.5rem] items-center justify-center whitespace-nowrap rounded-md border border-border bg-page/70 px-2 text-[10px] tabular-nums text-text-muted"
                        >
                          {formatNotificationTime(notification.createdAt, now)}
                        </time>
                        {notification.type === 'CHAT_MENTION' && notification.count > 1 && (
                          <span
                            aria-label={unread
                              ? `${notification.count} ${notification.count === 1 ? 'message' : 'messages'} in this conversation, ${notification.unreadCount} unread`
                              : `${notification.count} ${notification.count === 1 ? 'message' : 'messages'} in this conversation`}
                            className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-primary/25 bg-primary/[0.08] px-1.5 font-mono text-[10px] leading-none font-semibold tabular-nums text-primary"
                          >
                            {notification.count > 99 ? '99+' : notification.count}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="line-clamp-1 text-xs leading-5 font-normal text-text-muted">
                      {notification.message}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default NotificationFeedPage;
