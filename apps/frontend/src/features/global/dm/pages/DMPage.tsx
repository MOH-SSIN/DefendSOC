import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareLock, UserPlus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { dmService } from '../services/dm.service';
import type {
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
} from '../types/dm.types';
import { FriendsSidebar } from '../components/FriendsSidebar';
import { DirectChatPane } from '../components/DirectChatPane';
import { AddFriendModal } from '../components/AddFriendModal';

function DMPage() {
  const { user } = useAuth();
  const {
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
    refreshNotifications,
  } = useSocket();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendshipRecord[]>(
    []
  );
  const [selectedFriend, setSelectedFriend] = useState<OperatorProfile | null>(
    null
  );
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Load friends and pending requests from the API
  const loadFriendsData = useCallback(async () => {
    if (!user) return;
    try {
      const [acceptedList, allRequests] = await Promise.all([
        dmService.getAcceptedFriends(user.id),
        dmService.getPendingRequests(),
      ]);

      setFriends(acceptedList);
      setPendingRequests(allRequests as unknown as FriendshipRecord[]);

      const friendIds = acceptedList.map((entry) => entry.friend.id);
      if (friendIds.length > 0) {
        checkOnlineUsers(friendIds);
      }
    } catch (err) {
      console.error('[DMPage] Failed to load friends:', err);
    } finally {
      setIsLoadingFriends(false);
    }
  }, [user, checkOnlineUsers]);

  useEffect(() => {
    void loadFriendsData();
  }, [loadFriendsData]);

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
    void loadFriendsData();
  }, [latestSocialNotifId, loadFriendsData]);

  const clearMatchingRequestNotification = useCallback(
    async (senderId: string) => {
      const targetRequest = pendingRequests.find(
        (req) => (req.senderId ?? req.sender?.id) === senderId
      );
      const senderUsername = targetRequest?.sender?.username?.toLowerCase();

      const matchingNotif = notifications.find(
        (n) =>
          n.type === 'FRIEND_REQUEST' &&
          (n.senderId === senderId ||
            n.sender?.id === senderId ||
            (senderUsername &&
              (n.title?.toLowerCase().includes(senderUsername) ||
                n.message?.toLowerCase().includes(senderUsername))))
      );

      if (matchingNotif) {
        await markNotificationAsRead(matchingNotif.id);
      } else {
        await refreshNotifications();
      }
    },
    [pendingRequests, notifications, markNotificationAsRead, refreshNotifications]
  );

  const handleAcceptRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({
      senderId,
      status: 'ACCEPTED',
    });
    await clearMatchingRequestNotification(senderId);
    await loadFriendsData();
  };

  const handleRejectRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({
      senderId,
      status: 'REJECTED',
    });
    await clearMatchingRequestNotification(senderId);
    await loadFriendsData();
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
    await loadFriendsData();
  };

  const existingFriendIds = useMemo(
    () => new Set(friends.map((f) => f.friend.id)),
    [friends]
  );

  if (!user) return null;

  return (
    <div className="-mt-3 -mb-9 flex h-[calc(100dvh-120px)] min-h-[480px] w-full flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B1120]/95 shadow-[0_20px_50px_rgba(2,6,23,0.85),0_0_0_1px_rgba(6,182,212,0.08)] max-[860px]:-mt-2 max-[860px]:-mb-7 max-[860px]:h-[calc(100dvh-112px)] md:flex-row">      {/* Left Roster Pane (Hidden on mobile when a conversation is open) */}
      <div
        className={`${selectedFriend ? 'hidden md:flex' : 'flex w-full md:w-auto'
          }`}
      >
        <FriendsSidebar
          currentUserId={user.id}
          friends={friends}
          pendingRequests={pendingRequests}
          onlineUsers={onlineUsers}
          selectedFriendId={selectedFriend?.id ?? null}
          isLoading={isLoadingFriends}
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
            email: user.email,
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
            Select a friend to start a private conversation
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
            You can also add new friends by clicking the button below. Once added, you can start a private chat with them.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30"
          >
            <UserPlus className="h-4 w-4" />
            Add Friend
          </button>
        </div>
      )}

      <AddFriendModal
        isOpen={isAddModalOpen}
        currentUserId={user.id}
        existingFriendIds={existingFriendIds}
        onClose={() => setIsAddModalOpen(false)}
        onRequestSent={() => void loadFriendsData()}
      />
    </div>
  );
}

export default DMPage;