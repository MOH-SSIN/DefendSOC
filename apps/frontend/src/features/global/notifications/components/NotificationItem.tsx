import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Check,
  Loader2,
  MessageSquare,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import { showToast } from '@/components/ui/toast';
import { getWorkspaces } from '@/features/global/workspaces/services/workspace.service';
import type { NotificationType } from '../types/notification.types';
import { markNotificationsAsRead, type MarkNotificationAsRead } from '../utils/markNotificationsAsRead';
import {
  extractSenderUsernameFromNotification,
  type GroupedNotification,
} from '../utils/groupNotifications';
import {
  acceptInvitation,
  rejectInvitation,
} from '../../invitations/services/invitation.service';

interface NotificationItemProps {
  notification: GroupedNotification;
  onMarkAsRead: MarkNotificationAsRead;
  onClose?: () => void;
}

function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return 'Just now';

  const diffSeconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function getCategoryStyle(type: NotificationType) {
  switch (type) {
    case 'SOC_ALERT':
      return {
        icon: ShieldAlert,
        badgeBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
        accentBorder: 'border-l-rose-500',
        label: 'SIEM ALERT',
      };
    case 'WORKSPACE_MEMBER_UPDATED':
    case 'WORKSPACE_MEMBER_REMOVED':
    case 'WORKSPACE_INVITE':
    case 'WORKSPACE_INVITE_RESPONSE':
      return {
        icon: Building2,
        badgeBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
        accentBorder: 'border-l-amber-500',
        label: 'WORKSPACE',
      };
    case 'FRIEND_REQUEST':
    case 'FRIEND_ACCEPTED':
      return {
        icon: UserPlus,
        badgeBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
        accentBorder: 'border-l-emerald-500',
        label: 'FRIENDS',
      };
    case 'CHAT_MENTION':
      return {
        icon: MessageSquare,
        badgeBg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
        accentBorder: 'border-l-cyan-500',
        label: 'COMMS',
      };
    default:
      return {
        icon: Bell,
        badgeBg: 'bg-slate-700/40 border-slate-600/40 text-slate-300',
        accentBorder: 'border-l-cyan-500',
        label: 'SYSTEM',
      };
  }
}

function getDirectMessagePath(notification: GroupedNotification): string {
  const params = new URLSearchParams();
  const senderId = notification.senderId ?? notification.sender?.id;
  const senderUsername = extractSenderUsernameFromNotification(notification);

  if (senderId) {
    params.set('friendId', senderId);
  } else if (senderUsername) {
    params.set('friendUsername', senderUsername);
  }

  const search = params.toString();
  return search ? `/friends-dms?${search}` : '/friends-dms';
}

async function getNotificationWorkspacePath(
  workspaceId: string | null | undefined,
  section: 'members' | 'soc-chat',
): Promise<string> {
  if (!workspaceId) return '/workspaces';

  try {
    const { workspaces } = await getWorkspaces();
    const workspace = workspaces.find((item) => item.id === workspaceId);

    return workspace
      ? `/workspaces/${encodeURIComponent(workspace.slug)}/${section}`
      : '/workspaces';
  } catch {
    return '/workspaces';
  }
}

async function getWorkspaceDirectMessagePath(notification: GroupedNotification): Promise<string> {
  const path = await getNotificationWorkspacePath(notification.workspaceId, 'soc-chat');
  if (path === '/workspaces') return path;

  const params = new URLSearchParams();
  const senderId = notification.senderId ?? notification.sender?.id;
  const senderUsername = extractSenderUsernameFromNotification(notification);
  if (senderId) params.set('memberId', senderId);
  else if (senderUsername) params.set('memberUsername', senderUsername);
  return params.size ? `${path}?${params}` : path;
}

export function NotificationItem({
  notification,
  onMarkAsRead,
  onClose,
}: NotificationItemProps) {
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState<'ACCEPT' | 'REJECT' | null>(
    null,
  );
  const [isMarkingRead, setIsMarkingRead] = useState(false);

  const isProcessing = activeAction !== null || isMarkingRead;
  const style = getCategoryStyle(notification.type);
  const Icon = style.icon;
  const messageCount = notification.count ?? 1;
  const targetIds =
    notification.groupedIds?.length > 0
      ? notification.groupedIds
      : [notification.id];

  const isDeclinedAlert = notification.title
    ?.toLowerCase()
    .startsWith('friend request declined');

  const canRespondFriendRequest =
    notification.type === 'FRIEND_REQUEST' && !isDeclinedAlert;

  const markGroupAsRead = () => markNotificationsAsRead(targetIds, onMarkAsRead);
  const invitationId = notification.invitationId ?? notification.referenceId;
  const canRespondWorkspaceInvite =
    notification.type === 'WORKSPACE_INVITE' && Boolean(invitationId);

  const handleWorkspaceInviteAction = async (
    e: MouseEvent<HTMLButtonElement>,
    action: 'accept' | 'reject',
  ) => {
    e.stopPropagation();
    if (isProcessing || !invitationId) return;

    setActiveAction(action === 'accept' ? 'ACCEPT' : 'REJECT');

    try {
      if (action === 'accept') {
        await acceptInvitation(invitationId);
      } else {
        await rejectInvitation(invitationId);
      }
      showToast.success(action === 'accept' ? 'Workspace invitation accepted.' : 'Workspace invitation declined.');

      // Accept/reject deletes the invitation, which cascades to its notification.
      // Dismiss the stale client row locally instead of PATCHing the deleted row.
      window.dispatchEvent(
        new CustomEvent('defendsoc:notification-dismissed', {
          detail: { ids: targetIds },
        }),
      );
      window.dispatchEvent(new CustomEvent('defendsoc:invitations-updated'));

      if (action === 'accept') {
        window.dispatchEvent(new CustomEvent('defendsoc:workspaces-updated'));
        onClose?.();
        navigate('/workspaces');
      }
    } catch (err) {
      showToast.error(
        err instanceof Error
          ? err.message
          : 'Unable to respond to workspace invitation',
      );
    } finally {
      setActiveAction(null);
    }
  };

  const handleFriendRequestAction = async (
    e: MouseEvent<HTMLButtonElement>,
    status: 'ACCEPTED' | 'REJECTED',
  ) => {
    e.stopPropagation();
    if (isProcessing) return;

    setActiveAction(status === 'ACCEPTED' ? 'ACCEPT' : 'REJECT');

    try {
      const senderId =
        await dmService.resolveSenderIdFromNotification(notification);

      await dmService.respondToFriendRequest({ senderId, status });
      showToast.success(status === 'ACCEPTED' ? 'Friend request accepted.' : 'Friend request declined.');
      await markGroupAsRead();

      window.dispatchEvent(new CustomEvent('defendsoc:friends-updated'));

      onClose?.();
      if (status === 'ACCEPTED') {
        navigate('/friends-dms');
      }
    } catch (err) {
      showToast.error(
        err instanceof Error ? err.message : 'Unable to update friend request',
      );
    } finally {
      setActiveAction(null);
    }
  };

  const handleQuickMarkAsRead = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isProcessing) return;

    setIsMarkingRead(true);

    try {
      const { marked, total } = await markGroupAsRead();
      if (marked === total) showToast.success('Notification marked as read.');
      else if (marked === 0) showToast.error('Could not mark this notification as read.');
      else showToast.error('Some notifications in this group could not be marked as read.');
    } finally {
      setIsMarkingRead(false);
    }
  };

  const handleRowClick = async () => {
    if (isProcessing) return;

    setIsMarkingRead(true);
    try {
      const { marked, total } = await markGroupAsRead();
      if (marked < total) {
        showToast.error('Could not mark this notification as read.', `notification-read-${notification.id}`);
      }
    } finally {
      setIsMarkingRead(false);
    }

    if (notification.type === 'FRIEND_REQUEST' || notification.type === 'FRIEND_ACCEPTED') {
      window.dispatchEvent(new Event('defendsoc:friends-updated'));
    }

    if (notification.type === 'CHAT_MENTION' || notification.type === 'FRIEND_ACCEPTED') {
      const path = notification.type === 'CHAT_MENTION' && notification.workspaceId
        ? await getWorkspaceDirectMessagePath(notification)
        : getDirectMessagePath(notification);
      navigate(path);
      onClose?.();
      return;
    }

    if (notification.type === 'WORKSPACE_INVITE') {
      navigate('/invitations');
      onClose?.();
      return;
    }

    if (notification.type === 'WORKSPACE_MEMBER_REMOVED') {
      navigate('/workspaces');
      onClose?.();
      return;
    }

    if (notification.type === 'WORKSPACE_INVITE_RESPONSE') {
      const isAccepted =
        notification.title?.trim().toLowerCase() === 'invitation accepted';
      const targetPath = isAccepted
        ? await getNotificationWorkspacePath(notification.workspaceId ?? notification.referenceId, 'members')
        : '/workspaces';

      navigate(targetPath);
      onClose?.();
      return;
    }

    if (notification.link) {
      navigate(notification.link);
      onClose?.();
      return;
    }

    switch (notification.type) {
      case 'FRIEND_REQUEST':
        navigate('/friends-dms');
        onClose?.();
        break;
      case 'SOC_ALERT':
        navigate('/workspaces');
        onClose?.();
        break;
      default:
        break;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      void handleRowClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => void handleRowClick()}
      onKeyDown={handleKeyDown}
      className={`group relative flex cursor-pointer items-start gap-3 border-b border-slate-800/80 border-l-2 ${style.accentBorder} bg-[#0B1120]/90 px-4 py-3.5 transition-colors hover:bg-[#131C31]`}
    >
      {/* Category Icon */}
      <div
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${style.badgeBg}`}
      >
        <Icon className="h-4 w-4" />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-mono text-[10px] font-semibold tracking-wider text-cyan-400/90 uppercase">
              {notification.title || style.label}
            </span>

            {notification.type === 'CHAT_MENTION' && messageCount > 1 && (
              <span className="inline-flex shrink-0 items-center justify-center rounded-full border border-cyan-500/40 bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-cyan-300">
                {messageCount > 99 ? '99+' : messageCount}
              </span>
            )}
          </div>

          <span className="shrink-0 text-[11px] text-slate-500">
            {formatRelativeTime(notification.createdAt)}
          </span>
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed break-words text-slate-200">
          {notification.message}
        </p>

        {/* Inline Action Buttons for Incoming Friend Requests */}
        {canRespondFriendRequest && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => void handleFriendRequestAction(e, 'ACCEPTED')}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/20 px-3 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30 disabled:opacity-50"
            >
              {activeAction === 'ACCEPT' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              Accept
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => void handleFriendRequestAction(e, 'REJECTED')}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700 transition hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-500/40 disabled:opacity-50"
            >
              {activeAction === 'REJECT' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <X className="h-3 w-3" />
              )}
              Decline
            </button>
          </div>
        )}

        {/* Inline Action Buttons for Workspace Invites */}
        {canRespondWorkspaceInvite && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => void handleWorkspaceInviteAction(e, 'accept')}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 px-3 py-1 text-[11px] font-medium text-amber-300 ring-1 ring-amber-500/40 transition hover:bg-amber-500/30 disabled:opacity-50"
            >
              {activeAction === 'ACCEPT' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              Accept
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => void handleWorkspaceInviteAction(e, 'reject')}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700 transition hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-500/40 disabled:opacity-50"
            >
              {activeAction === 'REJECT' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <X className="h-3 w-3" />
              )}
              Decline
            </button>
          </div>
        )}

      </div>

      {/* Quick Dismiss / Mark Read Dot */}
      <button
        type="button"
        title="Mark as read"
        aria-label="Mark as read"
        disabled={isProcessing}
        onClick={(e) => void handleQuickMarkAsRead(e)}
        className="mt-1 shrink-0 rounded p-1 text-slate-500 opacity-0 transition hover:bg-slate-800 hover:text-cyan-400 focus-visible:opacity-100 group-hover:opacity-100 disabled:opacity-50"
      >
        <span className="block h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      </button>
    </div>
  );
}
