import { useState } from 'react';
import {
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
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';

interface FriendsSidebarProps {
  currentUserId: string;
  friends: FriendEntry[];
  pendingRequests: FriendshipRecord[];
  initialTab?: 'FRIENDS' | 'PENDING';
  onlineUsers: Set<string>;
  selectedFriendId: string | null;
  unreadCountsByFriendId: Record<string, number>;
  lastMessagePreviewsByFriendId: Record<string, string>;
  isLoading: boolean;
  onRetryLoad?: () => void;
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
  initialTab = 'FRIENDS',
  onlineUsers,
  selectedFriendId,
  unreadCountsByFriendId,
  lastMessagePreviewsByFriendId,
  isLoading,
  onRetryLoad,
  onSelectFriend,
  onOpenAddModal,
  onAcceptRequest,
  onRejectRequest,
  onCancelOrRemove,
}: FriendsSidebarProps) {
  const [activeTab, setActiveTab] = useState<'FRIENDS' | 'PENDING'>(initialTab);
  const [previousInitialTab, setPreviousInitialTab] = useState(initialTab);
  const [filterText, setFilterText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const normalizedUserId = currentUserId?.trim();

  if (previousInitialTab !== initialTab) {
    setPreviousInitialTab(initialTab);
    setActiveTab(initialTab);
  }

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

  const runAction = async (key: string, successMessage: string, fn: () => Promise<void>) => {
    setBusyId(key);
    try {
      await fn();
      showToast.success(successMessage);
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Action failed. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <aside className="flex min-h-0 w-full flex-col bg-card md:w-72 md:shrink-0 md:border-r md:border-border lg:w-80">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-4 pb-3">
        <h2 className="text-[11px] font-semibold tracking-wider text-text-soft uppercase">
          Friends &amp; DMs
        </h2>

        <button
          type="button"
          onClick={onOpenAddModal}
          title="Add Operator"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary-soft transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {/* Tabs */}
      <div className="mx-3 grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-border bg-input p-1">
        <button
          type="button"
          onClick={() => setActiveTab('FRIENDS')}
          aria-pressed={activeTab === 'FRIENDS'}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
            activeTab === 'FRIENDS'
              ? 'bg-primary/12 text-primary-soft'
              : 'text-text-muted hover:bg-white/[0.04] hover:text-text-secondary'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Friends ({friends.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PENDING')}
          aria-pressed={activeTab === 'PENDING'}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
            activeTab === 'PENDING'
              ? 'bg-primary/12 text-primary-soft'
              : 'text-text-muted hover:bg-white/[0.04] hover:text-text-secondary'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Pending
          {totalPendingCount > 0 && (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {totalPendingCount}
            </span>
          )}
        </button>
      </div>

      {/* Search Bar (Roster Tab) */}
      {activeTab === 'FRIENDS' && (
        <div className="shrink-0 px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-text-hint" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter operators..."
              aria-label="Filter operators"
              className="h-9 w-full rounded-lg border border-border bg-input pr-3 pl-9 text-xs text-text-secondary placeholder:text-text-faint transition-colors focus:border-primary/40 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* List Content */}
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-2.5">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-xs text-text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary-light" />
            Syncing roster...
          </div>
        ) : onRetryLoad && friends.length === 0 && pendingRequests.length === 0 ? (
          <div className="flex justify-center py-8">
            <Button variant="secondary" onClick={onRetryLoad}>Retry loading friends</Button>
          </div>
        ) : activeTab === 'FRIENDS' ? (
          filteredFriends.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-xs font-medium text-text-muted">
                You don&apos;t have any friend
              </p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="mt-2 text-xs font-medium text-primary-light hover:text-primary-light"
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
                lastMessagePreview={lastMessagePreviewsByFriendId[friend.id] ?? ''}
                onSelect={() => onSelectFriend(friend)}
                onRemove={
                  friendshipId
                    ? (id) => void runAction(id, 'Friend removed.', () => onCancelOrRemove(id))
                    : undefined
                }
              />
            ))
          )
        ) : (
          <div className="space-y-4">
            {/* Inbound Requests */}
            <div>
              <p className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-wider text-text-muted uppercase">
                Incoming Invites ({inboundRequests.length})
              </p>
              {inboundRequests.length === 0 ? (
                <p className="px-1 text-xs text-text-hint">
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
                        className="relative flex items-center justify-between gap-2.5 rounded-lg bg-white/[0.035] px-2.5 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative shrink-0">
                            <UserAvatar operator={senderProfile} size="sm" />
                            <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success ring-2 ring-card" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tracking-tight text-text">
                              {displayName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-text-muted">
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
                              void runAction(req.id, 'Friend request accepted.', () =>
                                onAcceptRequest(senderId)
                              )
                            }
                            title="Accept Invite"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-success/20 text-success transition hover:bg-success hover:text-page disabled:pointer-events-none disabled:opacity-40"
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
                              void runAction(req.id, 'Friend request declined.', () =>
                                onRejectRequest(senderId)
                              )
                            }
                            title="Decline Invite"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-text-muted transition hover:bg-danger/20 hover:text-danger-text disabled:pointer-events-none disabled:opacity-40"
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
              <p className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-wider text-text-muted uppercase">
                Outgoing Invites ({outboundRequests.length})
              </p>
              {outboundRequests.length === 0 ? (
                <p className="px-1 text-xs text-text-hint">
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
                        className="relative flex items-center justify-between gap-2.5 rounded-lg bg-white/[0.035] px-2.5 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative shrink-0">
                            <UserAvatar operator={receiverProfile} size="sm" />
                            <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-warning ring-2 ring-card" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tracking-tight text-text">
                              {displayName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-text-muted">
                              Pending response...
                            </p>
                          </div>
                        </div>

                        {/* Right: Cancel */}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(req.id, 'Friend request cancelled.', () =>
                              onCancelOrRemove(req.id)
                            )
                          }
                          title="Cancel Request"
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-text-soft transition hover:bg-danger/20 hover:text-danger-text disabled:pointer-events-none disabled:opacity-40"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-danger-text" />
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
