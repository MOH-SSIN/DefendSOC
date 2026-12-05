import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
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
import { extractSenderUsernameFromNotification } from '../utils/groupNotifications';

function relativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(
    Math.round((date.getTime() - Date.now()) / 60_000),
    'minute',
  );
}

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
    : type === 'CHAT_MENTION'
      ? MessageSquare
      : type.startsWith('WORKSPACE_')
        ? Building2
        : type.startsWith('FRIEND_')
          ? UserRoundPlus
          : Bell;
  return <Icon className="size-4" />;
}

function NotificationFeedPage() {
  const navigate = useNavigate();
  const { markNotificationAsRead } = useSocket();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleOpen = async (notification: AppNotification) => {
    if (!notification.isRead) {
      const marked = await markNotificationAsRead(notification.id);
      if (marked) {
        setNotifications((current) => current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ));
      }
    }

    const path = await routeForNotification(notification);
    navigate(path);
  };

  return (
    <section className="mx-auto w-full max-w-4xl space-y-5">
      <header className="flex items-center gap-3 border-b border-border pb-4">
        <div className="flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
          <Bell className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-text">All Notifications</h1>
          <p className="text-sm text-text-muted">Read and unread notifications from your account</p>
        </div>
      </header>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-text-muted">
            <Loader2 className="size-4 animate-spin" /> Loading notifications…
          </div>
        ) : error ? (
          <div className="space-y-3 py-12 text-center">
            <p className="text-sm text-danger-text">{error}</p>
            <Button variant="secondary" onClick={() => void loadNotifications()}>Try again</Button>
          </div>
        ) : notifications.length === 0 ? (
          <p className="py-16 text-center text-sm text-text-muted">No notifications yet.</p>
        ) : (
          <ul aria-label="All notifications" className="divide-y divide-border">
            {notifications.map((notification) => {
              const unread = !notification.isRead;
              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => void handleOpen(notification)}
                    className={`flex w-full items-start gap-3 border-l-[3px] px-4 py-4 text-left transition-colors ${
                      unread
                        ? 'border-l-primary bg-primary/[0.09] hover:bg-primary/[0.14]'
                        : 'border-l-transparent bg-transparent opacity-65 hover:bg-white/[0.03] hover:opacity-90'
                    }`}
                  >
                    <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border ${
                      unread ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-page text-text-muted'
                    }`}>
                      <NotificationIcon type={notification.type} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <span className={`text-sm font-semibold ${unread ? 'text-text' : 'text-text-muted'}`}>
                          {notification.title || notification.type.replaceAll('_', ' ')}
                        </span>
                        <time dateTime={notification.createdAt} className="text-xs text-text-muted">
                          {relativeTime(notification.createdAt)}
                        </time>
                      </span>
                      <span className={`mt-1 block whitespace-pre-wrap break-words text-sm leading-relaxed ${unread ? 'text-text' : 'text-text-muted'}`}>
                        {notification.message}
                      </span>
                    </span>
                    {unread && <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-primary shadow-[0_0_9px_currentColor]" />}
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
