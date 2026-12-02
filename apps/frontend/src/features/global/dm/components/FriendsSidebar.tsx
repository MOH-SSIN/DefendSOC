import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
} from '../types/friends-dms.types';
import { FriendItem } from './FriendItem';
import UserAvatar from '@/components/ui/UserAvatar';

interface FriendsSidebarProps {
  currentUserId: string;
  friends: FriendEntry[];
  pendingRequests: FriendshipRecord[];
  onlineUsers: Set<string>;
  selectedFriendId: string | null;
  unreadCountsByFriendId?: Record<string, number>;
  isLoading: boolean;
  onSelectFriend: (friend: OperatorProfile) => void;
  onOpenAddModal: () => void;
  onAcceptRequest: (senderId: string) => Promise<void>;
  onRejectRequest: (senderId: string) => Promise<void>;
  onCancelOrRemove: (friendshipId: string) => Promise<void>;
}

export function FriendsSidebar({
  currentUserId,
  friends,
  pendingRequests,
  onlineUsers,
  selectedFriendId,
  unreadCountsByFriendId = {},
  isLoading,
  onSelectFriend,
  onOpenAddModal,
  onAcceptRequest,
  onRejectRequest,
  onCancelOrRemove,
}: FriendsSidebarProps) {
  const [activeTab, setActiveTab] = useState<'FRIENDS' | 'PENDING'>('FRIENDS');
  const [filterText, setFilterText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const normalizedUserId = currentUserId?.trim();

  const inboundRequests = pendingRequests.filter((r) => {
    const receiverId = r.receiverId ?? r.receiver?.id;
    return receiverId === normalizedUserId;
  });

  const outboundRequests = pendingRequests.filter((r) => {
    const senderId = r.senderId ?? r.sender?.id;
    return senderId === normalizedUserId;
  });

  const totalPendingCount = inboundRequests.length + outboundRequests.length;

  const filteredFriends = friends.filter((entry) =>
    entry.friend.username.toLowerCase().includes(filterText.trim().toLowerCase())
  );

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyId(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Action failed. Please try again.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <aside className="flex w-full flex-col border-b border-slate-800/80 bg-[#0B101B] md:w-80 md:shrink-0 md:border-r md:border-b-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#080C14] px-4 py-3.5">
        <div className="space-y-0.5">
          <h2 className="text-xs font-bold tracking-wider text-slate-100 uppercase">
            Friends &amp; DMs
          </h2>
          <p className="text-[11px] text-slate-500">
            Friends, Requests, and Direct Messages
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          title="Add Operator"
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/30 transition hover:bg-sky-500/25"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800/80 bg-[#080C14]/70 p-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('FRIENDS');
            setActionError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            activeTab === 'FRIENDS'
              ? 'bg-[#192334] text-sky-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]'
              : 'text-slate-400 hover:bg-[#131B2B] hover:text-slate-200'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Friends ({friends.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('PENDING');
            setActionError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            activeTab === 'PENDING'
              ? 'bg-[#192334] text-sky-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]'
              : 'text-slate-400 hover:bg-[#131B2B] hover:text-slate-200'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Pending
          {totalPendingCount > 0 && (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {totalPendingCount}
            </span>
          )}
        </button>
      </div>

      {/* Error Banner */}
      {actionError && (
        <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-400 hover:text-rose-200"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Search Bar (Roster Tab) */}
      {activeTab === 'FRIENDS' && (
        <div className="p-3 pb-1">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter operators..."
              className="w-full rounded-xl border border-slate-800/90 bg-[#080C14] py-2 pr-3 pl-9 text-xs text-slate-200 placeholder-slate-500 transition focus:border-sky-500/50 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* List Content */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-xs text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-sky-400" />
            Syncing roster...
          </div>
        ) : activeTab === 'FRIENDS' ? (
          filteredFriends.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-xs font-medium text-slate-400">
                You don&apos;t have any friend
              </p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="mt-2 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                + Add your first Friend
              </button>
            </div>
          ) : (
            filteredFriends.map(({ friend, friendshipId }) => (
              <FriendItem
                key={friend.id}
                friend={friend}
                friendshipId={friendshipId}
                isOnline={onlineUsers.has(friend.id)}
                isSelected={selectedFriendId === friend.id}
                unreadCount={unreadCountsByFriendId[friend.id] ?? 0}
                onSelect={() => onSelectFriend(friend)}
                onRemove={
                  friendshipId
                    ? (id) => void runAction(id, () => onCancelOrRemove(id))
                    : undefined
                }
              />
            ))
          )
        ) : (
          <div className="space-y-4">
            {/* Inbound Requests */}
            <div>
              <p className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Incoming Invites ({inboundRequests.length})
              </p>
              {inboundRequests.length === 0 ? (
                <p className="px-1 text-xs text-slate-500">
                  No incoming requests
                </p>
              ) : (
                <div className="space-y-1.5">
                  {inboundRequests.map((req) => {
                    const senderId = req.senderId ?? req.sender?.id ?? '';
                    const senderProfile = req.sender ?? {
                      id: senderId,
                      username: 'Unknown Operator',
                      email: '',
                      avatarUrl: null,
                    };
                    const isBusy = busyId === req.id;
                    const displayName =
                      senderProfile.username.charAt(0).toUpperCase() +
                      senderProfile.username.slice(1);

                    return (
                      <div
                        key={req.id}
                        className="group relative flex items-center justify-between gap-3 rounded-2xl bg-[#131B2B]/90 px-3.5 py-3 shadow-[inset_3px_0_0_0_#38bdf8] transition-all duration-150 hover:bg-[#192334]"
                      >
                        {/* Left: Rounded-Square Avatar + Operator Info */}
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative shrink-0 [&_img]:rounded-xl [&>div]:rounded-xl">
                            <UserAvatar operator={senderProfile} size="md" />
                            <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#131B2B] group-hover:ring-[#192334]" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tracking-tight text-slate-100">
                              {displayName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-400">
                              Incoming connection request
                            </p>
                          </div>
                        </div>

                        {/* Right: Accept / Decline */}
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || !senderId}
                            onClick={() =>
                              void runAction(req.id, () =>
                                onAcceptRequest(senderId)
                              )
                            }
                            title="Accept Invite"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 transition hover:bg-emerald-500 hover:text-slate-950 disabled:pointer-events-none disabled:opacity-40"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || !senderId}
                            onClick={() =>
                              void runAction(req.id, () =>
                                onRejectRequest(senderId)
                              )
                            }
                            title="Decline Invite"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800/90 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-400 disabled:pointer-events-none disabled:opacity-40"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Outbound Requests */}
            <div>
              <p className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Outgoing Invites ({outboundRequests.length})
              </p>
              {outboundRequests.length === 0 ? (
                <p className="px-1 text-xs text-slate-500">
                  No outgoing requests
                </p>
              ) : (
                <div className="space-y-1.5">
                  {outboundRequests.map((req) => {
                    const receiverId =
                      req.receiverId ?? req.receiver?.id ?? '';
                    const receiverProfile = req.receiver ?? {
                      id: receiverId,
                      username: 'Operator',
                      email: '',
                      avatarUrl: null,
                    };
                    const isBusy = busyId === req.id;
                    const displayName =
                      receiverProfile.username.charAt(0).toUpperCase() +
                      receiverProfile.username.slice(1);

                    return (
                      <div
                        key={req.id}
                        className="group relative flex items-center justify-between gap-3 rounded-2xl bg-[#131B2B]/70 px-3.5 py-3 transition-all duration-150 hover:bg-[#192334]"
                      >
                        {/* Left: Rounded-Square Avatar + Operator Info */}
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative shrink-0 [&_img]:rounded-xl [&>div]:rounded-xl">
                            <UserAvatar operator={receiverProfile} size="md" />
                            <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-[#131B2B] group-hover:ring-[#192334]" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tracking-tight text-slate-100">
                              {displayName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-400">
                              Pending response...
                            </p>
                          </div>
                        </div>

                        {/* Right: Cancel */}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(req.id, () =>
                              onCancelOrRemove(req.id)
                            )
                          }
                          title="Cancel Request"
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:pointer-events-none disabled:opacity-40"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-400" />
                          ) : (
                            <X className="h-3.5 w-3.5" />
                          )}
                          Cancel
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}