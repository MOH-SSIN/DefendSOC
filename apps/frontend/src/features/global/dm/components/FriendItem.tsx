import { Trash2 } from 'lucide-react';
import ViewProfileButton from '@/features/global/components/ViewProfileButton';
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
      className={`group relative flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${isSelected
        ? 'bg-[#12263A]'
        : 'hover:bg-white/[0.04]'
        }`}
    >
      {/* Left: Avatar + Presence Dot */}
      <ViewProfileButton profile={friend} className="relative z-10 shrink-0">
        <UserAvatar operator={friend} size="sm" />
        <span
          className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ${isSelected
            ? 'ring-[#12263A]'
            : 'ring-[#0B1221] group-hover:ring-[#151C2B]'
          } ${isOnline ? 'bg-emerald-400' : 'bg-slate-600'}`}
        />
      </ViewProfileButton>
      <button
        type="button"
        aria-label={`Open conversation with ${friend.username}`}
        aria-pressed={isSelected}
        onClick={onSelect}
        className="min-w-0 flex-1 cursor-pointer rounded-md text-left after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
      >
        <span className="block truncate text-[13px] font-medium text-slate-200 group-hover:text-white">
          {displayName}
        </span>
        <span title={subtitle} className={`block truncate text-xs ${showUnreadBadge ? 'font-medium text-cyan-300' : 'text-slate-400'}`}>
          {subtitle}
        </span>
      </button>

      {/* Right: unread message count or remove action */}
      <div className="relative ml-auto flex h-7 w-7 shrink-0 items-center justify-center">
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
            onClick={() => {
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
