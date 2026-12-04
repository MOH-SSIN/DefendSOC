import { Trash2 } from 'lucide-react';
import UserAvatar from '@/components/ui/UserAvatar';
import type { OperatorProfile } from '../types/friends-dms.types';

interface FriendItemProps {
  friend: OperatorProfile;
  friendshipId?: string;
  isOnline: boolean;
  isSelected: boolean;
  unreadCount?: number;
  onSelect: () => void;
  onRemove?: (friendshipId: string) => void;
}

export function FriendItem({
  friend,
  friendshipId,
  isOnline,
  isSelected,
  unreadCount = 0,
  onSelect,
  onRemove,
}: FriendItemProps) {
  const displayName =
    friend.username.charAt(0).toUpperCase() + friend.username.slice(1);
  const subtitle =
    friend.bio?.trim() || friend.email?.trim() || 'Direct encrypted channel';

  const showUnreadBadge = !isSelected && unreadCount > 0;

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
            className={`mt-0.5 truncate text-xs ${showUnreadBadge ? 'font-medium text-cyan-300' : 'text-slate-400'
              }`}
          >
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right: Unread Message Badge / Online Status / Hover Remove */}
      <div className="flex shrink-0 items-center gap-2">
        {showUnreadBadge && (
          <span
            aria-label={`${unreadCount} unread messages`}
            className="inline-flex min-w-[1.35rem] items-center justify-center rounded-full border border-cyan-500/40 bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.25)]"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        <span
          className={`text-[11px] font-medium ${isOnline ? 'text-emerald-400' : 'text-slate-500'
            } ${onRemove && friendshipId ? 'group-hover:hidden' : ''}`}
        >
          {isOnline ? 'Online' : 'Offline'}
        </span>

        {onRemove && friendshipId && (
          <button
            type="button"
            title="Remove friend"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(friendshipId);
            }}
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-400 group-hover:inline-flex"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}