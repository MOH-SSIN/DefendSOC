import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareLock, UserPlus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { dmService } from '../services/dm.service';
import type {
  FriendRosterEntry,
  FriendshipRecord,
  OperatorProfile,
} from '../types/dm.types';
import { FriendsSidebar } from '../components/FriendsSidebar';
import { DirectChatPane } from '../components/DirectChatPane';
import { AddFriendModal } from '../components/AddFriendModal';

function DMPage() {
  const { user } = useAuth();
  const { onlineUsers, checkOnlineUsers, notifications } = useSocket();

  const [friends, setFriends] = useState<FriendRosterEntry[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendshipRecord[]>(
    []
  );
  const [selectedFriend, setSelectedFriend] = useState<OperatorProfile | null>(
    null
  );
  const [isLoadingRoster, setIsLoadingRoster] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const loadRosterData = useCallback(async () => {
    if (!user) return;
    try {
      const [acceptedList, allRequests] = await Promise.all([
        dmService.getAcceptedFriends(user.id),
        dmService.getPendingRequests(),
      ]);

      setFriends(acceptedList);
      setPendingRequests(allRequests);

      const friendIds = acceptedList.map((entry) => entry.friend.id);
      if (friendIds.length > 0) {
        checkOnlineUsers(friendIds);
      }
    } catch (err) {
      console.error('[DMPage] Failed to load roster:', err);
    } finally {
      setIsLoadingRoster(false);
    }
  }, [user, checkOnlineUsers]);

  useEffect(() => {
    void loadRosterData();
  }, [loadRosterData]);

  // Re-sync roster automatically when a friend request or acceptance arrives live
  const latestSocialNotifId = useMemo(() => {
    const social = notifications.find(
      (n) =>
        n.type === 'FRIEND_REQUEST' || n.type === 'FRIEND_REQUEST_ACCEPTED'
    );
    return social?.id ?? null;
  }, [notifications]);

  useEffect(() => {
    if (!latestSocialNotifId) return;
    void loadRosterData();
  }, [latestSocialNotifId, loadRosterData]);

  const handleAcceptRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({
      senderId,
      status: 'ACCEPTED',
    });
    await loadRosterData();
  };

  const handleRejectRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({
      senderId,
      status: 'REJECTED',
    });
    await loadRosterData();
  };

  const handleCancelOrRemove = async (friendshipId: string) => {
    await dmService.removeOrCancelFriendship(friendshipId);
    if (
      selectedFriend &&
      friends.some(
        (f) =>
          f.friendshipId === friendshipId && f.friend.id === selectedFriend.id
      )
    ) {
      setSelectedFriend(null);
    }
    await loadRosterData();
  };

  const existingFriendIds = useMemo(
    () => new Set(friends.map((f) => f.friend.id)),
    [friends]
  );

  if (!user) return null;

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-[#080C14]">
      {/* Left Roster Pane (Hidden on mobile when a conversation is open) */}
      <div
        className={`${
          selectedFriend ? 'hidden md:flex' : 'flex w-full md:w-auto'
        }`}
      >
        <FriendsSidebar
          currentUserId={user.id}
          friends={friends}
          pendingRequests={pendingRequests}
          onlineUsers={onlineUsers}
          selectedFriendId={selectedFriend?.id ?? null}
          isLoading={isLoadingRoster}
          onSelectFriend={(friend) => setSelectedFriend(friend)}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onCancelOrRemove={handleCancelOrRemove}
        />
      </div>

      {/* Right Chat Pane */}
      {selectedFriend ? (
        <DirectChatPane
          currentUser={{
            id: user.id,
            username: user.username,
            avatarUrl: user.avatarUrl ?? null,
          }}
          friend={selectedFriend}
          isOnline={onlineUsers.has(selectedFriend.id)}
          onBackMobile={() => setSelectedFriend(null)}
        />
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center md:flex">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.12)]">
            <MessageSquareLock className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-100">
            Select an Operator to Open Direct Comms
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
            Choose an active friend from your encrypted roster on the left, or
            add a new operator to establish a private 1-on-1 channel.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30"
          >
            <UserPlus className="h-4 w-4" />
            Add Operator to Roster
          </button>
        </div>
      )}

      <AddFriendModal
        isOpen={isAddModalOpen}
        currentUserId={user.id}
        existingFriendIds={existingFriendIds}
        onClose={() => setIsAddModalOpen(false)}
        onRequestSent={() => void loadRosterData()}
      />
    </div>
  );
}

export default DMPage;