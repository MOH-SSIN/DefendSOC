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
        ? 'bg-primary/[0.12]'
        : 'hover:bg-white/[0.04]'
        }`}
    >
      {/* Left: Avatar + Presence Dot */}
      <ViewProfileButton profile={friend} className="relative z-10 shrink-0">
        <UserAvatar operator={friend} size="sm" />
        <span
          className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ${isSelected
            ? 'ring-card'
            : 'ring-card group-hover:ring-card'
          } ${isOnline ? 'bg-success' : 'bg-text-faint'}`}
        />
      </ViewProfileButton>
      <button
        type="button"
        aria-label={`Open conversation with ${friend.username}`}
        aria-pressed={isSelected}
        onClick={onSelect}
        className="min-w-0 flex-1 cursor-pointer rounded-md text-left after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="block truncate text-[13px] font-medium text-text-secondary group-hover:text-white">
          {displayName}
        </span>
        <span title={subtitle} className={`block truncate text-xs ${showUnreadBadge ? 'font-medium text-primary-light' : 'text-text-muted'}`}>
          {subtitle}
        </span>
      </button>

      {/* Right: unread message count or remove action */}
      <div className="relative ml-auto flex h-7 w-7 shrink-0 items-center justify-center">
        {showUnreadBadge && (
          <span
            aria-label={`${unreadCount} unread messages`}
            className="inline-flex h-5 min-w-6 items-center justify-center rounded-md border border-primary/30 bg-primary/10 px-1.5 font-mono text-[10px] leading-none font-semibold text-primary-light group-hover:hidden group-focus-within:hidden"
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
            className={`h-7 w-7 items-center justify-center rounded-lg text-text-muted transition hover:bg-danger/20 hover:text-danger-text focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-danger ${showUnreadBadge ? 'hidden group-hover:inline-flex group-focus-within:inline-flex' : 'inline-flex'}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
