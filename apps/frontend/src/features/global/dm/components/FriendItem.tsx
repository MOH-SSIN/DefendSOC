import { MessageSquare, UserMinus } from 'lucide-react';
import type { OperatorProfile } from '../types/dm.types';

interface FriendItemProps {
  friend: OperatorProfile;
  friendshipId?: string;
  isOnline: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onRemove?: (friendshipId: string) => void;
}

export function FriendItem({
  friend,
  friendshipId,
  isOnline,
  isSelected,
  onSelect,
  onRemove,
}: FriendItemProps) {
  const initials = friend.username.slice(0, 2).toUpperCase();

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
      className={`group flex cursor-pointer items-center justify-between gap-3 border-0 px-0 py-2 transition ${
        isSelected
          ? 'border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.08)]'
          : 'border-transparent bg-transparent hover:border-slate-800 hover:bg-[#131C31]/80'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        {/* Avatar + Live Presence Dot */}
        <div className="relative shrink-0">
          {friend.avatarUrl ? (
            <img
              src={friend.avatarUrl}
              alt={friend.username}
              className="h-9 w-9 rounded-lg border border-slate-700 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0F172A] font-mono text-xs font-bold text-cyan-400">
              {initials}
            </div>
          )}

          <span
            title={isOnline ? 'Online' : 'Offline'}
            className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1120] ${
              isOnline
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                : 'bg-slate-600'
            }`}
          />
        </div>

        {/* Operator Name & Telemetry Status */}
        <div className="min-w-0">
          <p
            className={`truncate text-xs font-semibold ${
              isSelected ? 'text-cyan-300' : 'text-slate-100'
            }`}
          >
            {friend.username.charAt(0).toUpperCase() + friend.username.slice(1)}
          </p>
          <p className="font-mono text-[10px] tracking-wide uppercase">
            {isOnline ? (
              <span className="text-emerald-400">ONLINE</span>
            ) : (
              <span className="text-slate-500">OFFLINE</span>
            )}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex shrink-0 items-center gap-1">
        <span
          className={`rounded-md p-1.5 transition ${
            isSelected
              ? 'text-cyan-400'
              : 'text-slate-500 group-hover:text-cyan-400'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
        </span>

        {friendshipId && onRemove && (
          <button
            type="button"
            title="Remove from roster"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(friendshipId);
            }}
            className="rounded-md p-1.5 text-slate-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
          >
            <UserMinus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}