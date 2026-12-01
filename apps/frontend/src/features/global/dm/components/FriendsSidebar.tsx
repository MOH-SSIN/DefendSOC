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

  const onlyPending = pendingRequests.filter(
    (r) => !r.status || r.status === 'PENDING',
  );

  const inboundRequests = onlyPending.filter((r) => {
    const receiverId = r.receiverId ?? r.receiver?.id;
    return Boolean(normalizedUserId) && receiverId === normalizedUserId;
  });

  const outboundRequests = onlyPending.filter((r) => {
    const senderId = r.senderId ?? r.sender?.id;
    return Boolean(normalizedUserId) && senderId === normalizedUserId;
  });

  const totalPendingCount = inboundRequests.length + outboundRequests.length;

  const filteredFriends = friends.filter((entry) =>
    entry.friend.username
      .toLowerCase()
      .includes(filterText.trim().toLowerCase()),
  );

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyId(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Action failed. Please try again.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <aside className="flex w-full flex-col border-b border-slate-800 bg-[#080C14] md:w-80 md:shrink-0 md:border-r md:border-b-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080C14] px-4 py-3.5">
        <div className="space-y-0.5 bg-[#080C14]">
          <h2 className="text-xs font-bold tracking-wider text-slate-100 uppercase">
            Friends & DMs
          </h2>
          <p className="text-[11px] text-slate-500">
            Friends, Requests, and Direct Messages
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          title="Add Operator"
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 px-2.5 py-1.5 text-xs font-medium text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 border-b border-slate-800 bg-[#080C14]/60 p-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('FRIENDS');
            setActionError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            activeTab === 'FRIENDS'
              ? 'bg-[#131C31] text-cyan-300 ring-1 ring-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200'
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
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            activeTab === 'PENDING'
              ? 'bg-[#131C31] text-cyan-300 ring-1 ring-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Pending
          {totalPendingCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold text-white ${
                inboundRequests.length > 0 ? 'bg-rose-500' : 'bg-amber-500/80'
              }`}
            >
              {inboundRequests.length > 0
                ? inboundRequests.length
                : totalPendingCount}
            </span>
          )}
        </button>
      </div>

      {/* Error Banner */}
      {actionError && (
        <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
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
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter operators..."
              className="w-full rounded-lg border border-slate-800 bg-[#080C14] py-2 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500/50 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* List Content */}
      <div className="flex-1 space-y-1 overflow-y-auto p-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-xs text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
            Syncing roster...
          </div>
        ) : activeTab === 'FRIENDS' ? (
          filteredFriends.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-xs font-medium text-slate-400">
                You don't have any friend
              </p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="mt-2 text-xs font-medium text-cyan-400 hover:text-cyan-300"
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
              <p className="mb-2 font-mono text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">
                Incoming Invites ({inboundRequests.length})
              </p>
              {inboundRequests.length === 0 ? (
                <p className="text-xs text-slate-500">No incoming requests</p>
              ) : (
                <div className="space-y-2">
                  {inboundRequests.map((req) => {
                    const senderId = req.senderId ?? req.sender?.id ?? '';
                    return (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#080C14] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-100">
                            {req.sender?.username || 'Unknown Operator'}
                          </p>
                          <p className="font-mono text-[10px] text-emerald-400">
                            AWAITING APPROVAL
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === req.id || !senderId}
                            onClick={() =>
                              void runAction(req.id, () =>
                                onAcceptRequest(senderId),
                              )
                            }
                            title="Accept"
                            className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id || !senderId}
                            onClick={() =>
                              void runAction(req.id, () =>
                                onRejectRequest(senderId),
                              )
                            }
                            title="Reject"
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 ring-1 ring-slate-700 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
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
              <p className="mb-2 font-mono text-[10px] font-semibold tracking-wider text-amber-400 uppercase">
                Sent Requests ({outboundRequests.length})
              </p>
              {outboundRequests.length === 0 ? (
                <p className="text-xs text-slate-500">No outgoing requests</p>
              ) : (
                <div className="space-y-2">
                  {outboundRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#080C14] p-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-100">
                          {req.receiver?.username || 'Operator'}
                        </p>
                        <p className="font-mono text-[10px] text-amber-400">
                          PENDING RESPONSE
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() =>
                          void runAction(req.id, () =>
                            onCancelOrRemove(req.id),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700 transition hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-500/40 disabled:opacity-50"
                      >
                        {busyId === req.id && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}