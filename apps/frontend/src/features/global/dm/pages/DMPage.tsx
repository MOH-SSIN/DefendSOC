import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareLock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { dmService } from '../services/friends-dms.service';
import type {
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
} from '../types/friends-dms.types';
import { FriendsSidebar } from '../components/FriendsSidebar';
import { DirectChatPane } from '../components/DirectChatPane';
import { AddFriendModal } from '../components/AddFriendModal';

export default function DMPage() {
  const { user } = useAuth();
  const {
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
    refreshNotifications,
  } = useSocket();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendshipRecord[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<OperatorProfile | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const existingFriendIds = useMemo(
    () => new Set(friends.map((entry) => entry.friend.id)),
    [friends],
  );

  const loadRosterData = useCallback(
    async (silent = false) => {
      if (!user?.id) return;
      if (!silent) setIsLoading(true);
      try {
        const [accepted, pending] = await Promise.all([
          dmService.getAcceptedFriends(user.id),
          dmService.getPendingRequests(),
        ]);

        setFriends(accepted);
        setPendingRequests(pending);

        // Close active DM pane immediately if the friend was removed
        setSelectedFriend((current) => {
          if (!current) return null;
          const stillFriends = accepted.some((f) => f.friend.id === current.id);
          return stillFriends ? current : null;
        });

        const friendIds = accepted.map((entry) => entry.friend.id);
        if (friendIds.length > 0) {
          checkOnlineUsers(friendIds);
        }
      } catch (err) {
        console.error('Failed to sync DM roster:', err);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [user?.id, checkOnlineUsers],
  );

  // Initial load + listen to SocketContext CustomEvent bridge
  useEffect(() => {
    void loadRosterData(false);

    const handleSync = () => {
      void loadRosterData(true);
    };

    window.addEventListener('defendsoc:friends-updated', handleSync);
    return () => {
      window.removeEventListener('defendsoc:friends-updated', handleSync);
    };
  }, [loadRosterData]);

  // Clear matching unread FRIEND_REQUEST notification in top-right Bell
  const clearMatchingRequestNotification = useCallback(
    async (senderId: string) => {
      const targetReq = pendingRequests.find(
        (r) => (r.senderId ?? r.sender?.id) === senderId,
      );
      const senderUsername = targetReq?.sender?.username?.toLowerCase();

      const matchingNotif = notifications.find(
        (n) =>
          n.type === 'FRIEND_REQUEST' &&
          (n.senderId === senderId ||
            n.sender?.id === senderId ||
            (senderUsername &&
              n.title?.toLowerCase().includes(senderUsername))),
      );

      if (matchingNotif) {
        await markNotificationAsRead(matchingNotif.id);
      } else {
        await refreshNotifications();
      }
    },
    [pendingRequests, notifications, markNotificationAsRead, refreshNotifications],
  );

  const handleAcceptRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({ senderId, status: 'ACCEPTED' });
    await clearMatchingRequestNotification(senderId);
    await loadRosterData(true);
  };

  const handleRejectRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({ senderId, status: 'REJECTED' });
    await clearMatchingRequestNotification(senderId);
    await loadRosterData(true);
  };

  const handleCancelOrRemove = async (friendshipId: string) => {
    await dmService.cancelOrRemoveFriendship(friendshipId);
    await loadRosterData(true);
  };

  if (!user) return null;

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#080C14] text-slate-100">
      <div className={selectedFriend ? 'hidden md:flex' : 'flex w-full md:w-auto'}>
        <FriendsSidebar
          currentUserId={user.id}
          friends={friends}
          pendingRequests={pendingRequests}
          onlineUsers={onlineUsers}
          selectedFriendId={selectedFriend?.id ?? null}
          isLoading={isLoading}
          onSelectFriend={setSelectedFriend}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onCancelOrRemove={handleCancelOrRemove}
        />
      </div>

      {selectedFriend ? (
        <DirectChatPane
          currentUser={{
            id: user.id,
            username: user.username,
            email: user.email,
            avatarUrl: user.avatarUrl ?? null,
          }}
          friend={selectedFriend}
          isOnline={onlineUsers.has(selectedFriend.id)}
          onBackMobile={() => setSelectedFriend(null)}
        />
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center bg-[#080C14] text-slate-500 md:flex">
          <MessageSquareLock className="mb-3 h-10 w-10 text-slate-700" />
          <p className="text-sm font-medium text-slate-300">
            Select an operator to open an encrypted channel
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Messages are persisted and delivered in real time over WSS
          </p>
        </div>
      )}

      <AddFriendModal
        isOpen={isAddModalOpen}
        currentUserId={user.id}
        existingFriendIds={existingFriendIds}
        onClose={() => setIsAddModalOpen(false)}
        onRequestSent={() => void loadRosterData(true)}
      />
    </div>
  );
}