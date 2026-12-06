import { Trash2 } from 'lucide-react';
import UserAvatar from '@/components/ui/UserAvatar';
import type { OperatorProfile } from '../types/friends-dms.types';

interface FriendItemProps {
  friend: OperatorProfile;
  friendshipId?: string;
  isOnline: boolean;
  isSelected: boolean;
  unreadCount?: number;
  lastMessagePreview: string;
  onSelect: () => void;
  onRemove?: (friendshipId: string) => void;
}

export function FriendItem({
  friend,
  friendshipId,
  isOnline,
  isSelected,
  unreadCount = 0,
  lastMessagePreview,
  onSelect,
  onRemove,
}: FriendItemProps) {
  const displayName =
    friend.username.charAt(0).toUpperCase() + friend.username.slice(1);
  const subtitle = lastMessagePreview || 'No messages yet';

  const showUnreadBadge = unreadCount > 0;
  const canRemoveFriend = Boolean(onRemove && friendshipId);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-3 transition-all duration-150 ${isSelected
        ? 'bg-[#192334] shadow-[inset_3px_0_0_0_#38bdf8]'
        : 'bg-transparent hover:bg-[#131B2B]'
        }`}
    >
      {/* Left: Avatar + Presence Dot */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative shrink-0 [&_img]:rounded-xl [&>div]:rounded-xl">
          <UserAvatar operator={friend} size="md" />
          <span
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ${isSelected
              ? 'ring-[#192334]'
              : 'ring-[#0B101B] group-hover:ring-[#131B2B]'
              } ${isOnline ? 'bg-emerald-400' : 'bg-slate-600'}`}
          />
        </div>

        {/* Name + Subtitle */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-tight text-slate-100 group-hover:text-white">
            {displayName}
          </p>
          <p
            title={subtitle}
            className={`mt-0.5 truncate text-xs ${showUnreadBadge ? 'font-medium text-cyan-300' : 'text-slate-400'
              }`}
          >
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right: unread message count or remove action */}
      <div className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center">
        {showUnreadBadge && (
          <span
            aria-label={`${unreadCount} unread messages`}
            className="inline-flex h-5 min-w-6 items-center justify-center rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 font-mono text-[10px] leading-none font-semibold text-cyan-300 group-hover:hidden group-focus-within:hidden"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {canRemoveFriend && (
          <button
            type="button"
            title="Remove friend"
            aria-label={`Remove ${friend.username} from friends`}
            onClick={(e) => {
              e.stopPropagation();
              if (friendshipId) onRemove?.(friendshipId);
            }}
            className={`h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-400 ${showUnreadBadge ? 'hidden group-hover:inline-flex group-focus-within:inline-flex' : 'inline-flex'}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
