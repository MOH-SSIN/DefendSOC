import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Check,
  Hash,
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
import { formatNotificationTime } from '../utils/formatNotificationTime';
import {
  acceptInvitation,
  rejectInvitation,
} from '../../invitations/services/invitation.service';

interface NotificationItemProps {
  notification: GroupedNotification;
  workspaceNamesById: Record<string, string>;
  now: number;
  onMarkAsRead: MarkNotificationAsRead;
  onClose?: () => void;
  variant?: 'compact' | 'page';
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
    case 'WORKSPACE_CHANNEL_CREATED':
      return {
        icon: Hash,
        badgeBg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
        accentBorder: 'border-l-cyan-500',
        label: 'CHANNEL',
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
  workspaceNamesById,
  now,
  onMarkAsRead,
  onClose,
  variant = 'compact',
}: NotificationItemProps) {
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState<'ACCEPT' | 'REJECT' | null>(
    null,
  );
  const [isMarkingRead, setIsMarkingRead] = useState(false);

  const isProcessing = activeAction !== null || isMarkingRead;
  const isPage = variant === 'page';
  const style = getCategoryStyle(notification.type);
  const Icon = style.icon;
  const conversationLabel = notification.type !== 'CHAT_MENTION'
    ? null
    : notification.workspaceId
      ? workspaceNamesById[notification.workspaceId] ?? 'Workspace chat'
      : 'Friends & DMs';
  const senderName = extractSenderUsernameFromNotification(notification);
  const messageTitle = senderName
    ? `Direct message from ${senderName}`
    : notification.title || style.label;
  const messageCount = notification.count ?? 1;
  const isUnread = notification.unreadCount > 0;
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

    if (notification.type === 'WORKSPACE_CHANNEL_CREATED') {
      const path = await getNotificationWorkspacePath(notification.workspaceId, 'soc-chat');
      const params = new URLSearchParams();
      if (notification.referenceId) params.set('channelId', notification.referenceId);
      const query = params.toString();
      navigate(query ? `${path}?${query}` : path);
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

  const rowClasses = isPage
    ? 'gap-3 px-4 py-4 hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:gap-4 sm:px-[22px] sm:py-[18px]'
    : `gap-3 border-b border-slate-800/80 border-l-2 px-4 py-3.5 hover:bg-[#131C31] ${isUnread
      ? `${style.accentBorder} bg-[#11182D]`
      : 'border-l-transparent bg-[#0B1120]/70 opacity-70'}`;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => void handleRowClick()}
      onKeyDown={handleKeyDown}
      className={`relative flex cursor-pointer items-start transition-colors ${rowClasses}`}
    >
      {/* Category Icon */}
      <div
        className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border ${isPage ? 'sm:size-10' : ''} ${style.badgeBg}`}
      >
        <Icon className="h-4 w-4" />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className={`grid min-w-0 items-center ${isPage
          ? 'gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_auto]'
          : 'grid-cols-[minmax(0,1fr)_auto] gap-3'}`}>
          <span className={isPage
            ? 'min-w-0 text-sm font-semibold text-text [overflow-wrap:anywhere]'
            : 'min-w-0 truncate font-mono text-[10px] font-semibold tracking-wider text-cyan-400/90 uppercase'}>
            {notification.type === 'CHAT_MENTION' ? messageTitle : notification.title || style.label}
          </span>

          <div className={`flex shrink-0 items-center gap-2 ${isPage ? 'sm:ml-auto' : 'ml-auto'}`}>
            <time
              dateTime={notification.createdAt}
              title={formatNotificationTime(notification.createdAt, now)}
              className={isPage
                ? 'whitespace-nowrap text-xs text-text-muted tabular-nums'
                : 'inline-flex min-w-[4.5rem] items-center justify-center whitespace-nowrap rounded-full border border-slate-700/70 bg-slate-900/60 px-2 py-1 text-[10px] text-slate-400'}
            >
              {formatNotificationTime(notification.createdAt, now)}
            </time>
            {notification.type === 'CHAT_MENTION' && messageCount > 1 && (
              <span
                aria-label={isUnread
                  ? `${messageCount} ${messageCount === 1 ? 'message' : 'messages'} in this conversation, ${notification.unreadCount} unread`
                  : `${messageCount} ${messageCount === 1 ? 'message' : 'messages'} in this conversation`}
                className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-primary/15 px-1.5 font-mono text-[10px] leading-none font-semibold text-primary ring-1 ring-inset ring-primary/30"
              >
                {messageCount > 99 ? '99+' : messageCount}
              </span>
            )}
          </div>
        </div>

        {conversationLabel ? (
          <div className={`mt-1 flex min-w-0 items-center gap-1.5 ${isPage ? 'flex-wrap' : ''}`}>
            <span
              title={conversationLabel}
              className={isPage
                ? 'max-w-full shrink-0 truncate rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary-text'
                : 'max-w-28 shrink-0 truncate rounded-full border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300'}
            >
              {conversationLabel}
            </span>
            <p
              title={notification.message}
              className={isPage
                ? 'line-clamp-2 max-w-[80ch] flex-1 basis-40 text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]'
                : 'min-w-0 flex-1 truncate text-[11px] leading-relaxed font-normal text-slate-400'}
            >
              {notification.message}
            </p>
          </div>
        ) : (
          <p className={isPage
            ? 'mt-1.5 line-clamp-2 max-w-[80ch] text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]'
            : 'mt-1 line-clamp-1 text-[11px] leading-relaxed font-normal break-words text-slate-400'}>
            {notification.message}
          </p>
        )}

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
    </div>
  );
}
