import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  // Building2,
  Check,
  Loader2,
  MessageSquare,
  // ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import type {
  AppNotification,
  NotificationType,
} from '../types/notification.types';

interface NotificationItemProps {
  notification: AppNotification;
  onMarkAsRead: (id: string) => Promise<void>;
  onClose?: () => void;
}

function formatRelativeTime(isoDate: string): string {
  const diffSeconds = Math.max(
    1,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000)
  );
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
    // case 'SOC_ALERT':
    //   return {
    //     icon: ShieldAlert,
    //     badgeBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
    //     accentBorder: 'border-l-rose-500',
    //     label: 'SIEM ALERT',
    //   };
    // case 'WORKSPACE_INVITE':
    // case 'WORKSPACE_INVITE_RESPONSE':
    //   return {
    //     icon: Building2,
    //     badgeBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    //     accentBorder: 'border-l-amber-500',
    //     label: 'WORKSPACE',
    //   };
    case 'FRIEND_REQUEST':
    case 'FRIEND_REQUEST_ACCEPTED':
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

export function NotificationItem({
  notification,
  onMarkAsRead,
  onClose,
}: NotificationItemProps) {
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState<'ACCEPT' | 'REJECT' | null>(
    null
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const isProcessing = activeAction !== null;
  const style = getCategoryStyle(notification.type);
  const Icon = style.icon;

  // const canRespondWorkspaceInvite =
  //   notification.type === 'WORKSPACE_INVITE' && Boolean(notification.invitationId);

  const isFriendRequest = notification.type === 'FRIEND_REQUEST';

  // const handleWorkspaceInviteAction = async (
  //   e: React.MouseEvent,
  //   decision: 'accept' | 'reject'
  // ) => {
  //   e.stopPropagation();
  //   if (!notification.invitationId || isProcessing) return;

  //   setActiveAction(decision === 'accept' ? 'ACCEPT' : 'REJECT');
  //   setActionError(null);
  //   try {
  //     const res = await fetch(
  //       `/api/v1/invitations/${notification.invitationId}/${decision}`,
  //       {
  //         method: 'POST',
  //         credentials: 'include',
  //         headers: { 'Content-Type': 'application/json' },
  //       }
  //     );

  //     if (!res.ok) {
  //       throw new Error(`Failed to ${decision} invitation`);
  //     }

  //     await onMarkAsRead(notification.id);
  //   } catch (err) {
  //     setActionError(
  //       err instanceof Error ? err.message : 'Unable to process invitation'
  //     );
  //   } finally {
  //     setActiveAction(null);
  //   }
  // };

  const handleFriendRequestAction = async (
    e: React.MouseEvent,
    status: 'ACCEPTED' | 'REJECTED'
  ) => {
    e.stopPropagation();
    if (isProcessing) return;

    setActionError(null);
    try {
      const senderId = await dmService.resolveSenderIdFromNotification(notification);

      await dmService.respondToFriendRequest({
        senderId,
        status,
      });

      await onMarkAsRead(notification.id);

      // Notify DMPage (if already mounted) to re-fetch Friends & Pending Invites
      window.dispatchEvent(new Event('defendsoc:friends-updated'));

      onClose?.();
      if (status === 'ACCEPTED') {
        navigate('/friends-dms');
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update friend request'
      );
    } finally {
      setActiveAction(null);
    }
  };

  const handleRowClick = async () => {
    if (isProcessing) return;
    await onMarkAsRead(notification.id);

    if (
      notification.type === 'FRIEND_REQUEST' ||
      notification.type === 'FRIEND_REQUEST_ACCEPTED'
    ) {
      window.dispatchEvent(new Event('defendsoc:friends-updated'));
    }

    if (notification.link) {
      navigate(notification.link);
      onClose?.();
      return;
    }

    if (notification.type === 'WORKSPACE_INVITE') {
      navigate('/invitations');
      onClose?.();
    } else if (
      notification.type === 'FRIEND_REQUEST' ||
      notification.type === 'FRIEND_REQUEST_ACCEPTED' ||
      notification.type === 'CHAT_MENTION'
    ) {
      navigate('/friends-dms');
      onClose?.();
    } else if(notification.type === 'SOC_ALERT') {
      navigate('/workspaces');
      onClose?.();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => void handleRowClick()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void handleRowClick();
        }
      }}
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
          <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-400/90 uppercase">
            {notification.title || style.label}
          </span>
          <span className="shrink-0 text-[11px] text-slate-500">
            {formatRelativeTime(notification.createdAt)}
          </span>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-slate-200">
          {notification.message}
        </p>

        {/* Inline Action Buttons for Workspace Invites */}
        {/* {canRespondWorkspaceInvite && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => void handleWorkspaceInviteAction(e, 'accept')}
              className="inline-flex items-center gap-1 rounded-md bg-cyan-500/20 px-2.5 py-1 text-[11px] font-medium text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30 disabled:opacity-50"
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
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700 transition hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-500/40 disabled:opacity-50"
            >
              {activeAction === 'REJECT' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <X className="h-3 w-3" />
              )}
              Decline
            </button>
          </div>
        )} */}

        {/* Inline Action Buttons for Friend Requests */}
        {isFriendRequest && (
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

        {actionError && (
          <p className="mt-1.5 text-[11px] text-rose-400">{actionError}</p>
        )}
      </div>

      {/* Quick Dismiss / Mark Read Dot */}
      <button
        type="button"
        title="Mark as read"
        onClick={(e) => {
          e.stopPropagation();
          void onMarkAsRead(notification.id);
        }}
        className="mt-1 shrink-0 rounded p-1 text-slate-500 opacity-0 transition hover:bg-slate-800 hover:text-cyan-400 group-hover:opacity-100"
      >
        <span className="block h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      </button>
    </div>
  );
}