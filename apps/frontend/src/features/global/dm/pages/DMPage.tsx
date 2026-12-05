import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareLock } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { showToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { isNotificationFromFriend } from '@/features/global/notifications/utils/groupNotifications';
import { AddFriendModal } from '../components/AddFriendModal';
import { DirectChatPane } from '../components/DirectChatPane';
import { FriendsSidebar } from '../components/FriendsSidebar';
import { dmService } from '../services/friends-dms.service';
import type {
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
} from '../types/friends-dms.types';

export function DMPage() {
  const { user } = useAuth();
  const {
    isConnected,
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
    refreshNotifications,
  } = useSocket();

  const [searchParams, setSearchParams] = useSearchParams();
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendshipRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [rosterLoadFailed, setRosterLoadFailed] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const requestedFriendId = searchParams.get('friendId')?.trim() ?? '';
  const requestedFriendUsername =
    searchParams.get('friendUsername')?.trim().toLowerCase() ?? '';

  const selectedFriend = useMemo(() => {
    if (requestedFriendId) {
      return (
        friends.find((entry) => entry.friend.id === requestedFriendId)?.friend ??
        null
      );
    }

    if (requestedFriendUsername) {
      return (
        friends.find(
          (entry) =>
            entry.friend.username.trim().toLowerCase() ===
            requestedFriendUsername,
        )?.friend ?? null
      );
    }

    return null;
  }, [friends, requestedFriendId, requestedFriendUsername]);

  const loadFriendsData = useCallback(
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
        setRosterLoadFailed(false);

        const friendIds = accepted.map((entry) => entry.friend.id);
        if (friendIds.length > 0) {
          checkOnlineUsers(friendIds);
        }
      } catch (err) {
        console.error('Failed to sync DM roster:', err);
        if (!silent) {
          setRosterLoadFailed(true);
          showToast.error(err instanceof Error ? err.message : 'Could not load your friends.', 'friends-roster');
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [user?.id, checkOnlineUsers],
  );

  useEffect(() => {
    void loadFriendsData(false);

    const handleSync = () => {
      void loadFriendsData(true);
    };

    window.addEventListener('defendsoc:friends-updated', handleSync);
    return () => {
      window.removeEventListener('defendsoc:friends-updated', handleSync);
    };
  }, [loadFriendsData]);

  useEffect(() => {
    if (!isConnected || friends.length === 0) return;
    checkOnlineUsers(friends.map((entry) => entry.friend.id));
  }, [isConnected, friends, checkOnlineUsers]);

  // Per-friend unread count derived from unread CHAT_MENTION notifications (0 when selected)
  const unreadCountsByFriendId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of friends) {
      if (selectedFriend?.id === entry.friend.id) {
        counts[entry.friend.id] = 0;
        continue;
      }
      counts[entry.friend.id] = notifications.filter(
        (n) => !n.isRead && isNotificationFromFriend(n, entry.friend),
      ).length;
    }
    return counts;
  }, [friends, notifications, selectedFriend?.id]);

  const markFriendMessagesAsRead = useCallback(
    async (friend: OperatorProfile) => {
      const unreadFromFriend = notifications.filter(
        (n) => !n.isRead && isNotificationFromFriend(n, friend),
      );
      if (unreadFromFriend.length === 0) return;

      await Promise.allSettled(
        unreadFromFriend.map((n) => markNotificationAsRead(n.id)),
      );
    },
    [notifications, markNotificationAsRead],
  );

  const handleSelectFriend = useCallback(
    (friend: OperatorProfile) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('friendId', friend.id);
          next.delete('friendUsername');
          return next;
        },
        { replace: true },
      );
      void markFriendMessagesAsRead(friend);
    },
    [markFriendMessagesAsRead, setSearchParams],
  );

  const handleCloseFriend = useCallback(() => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('friendId');
        next.delete('friendUsername');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  // If a message arrives while this friend's chat is already open, clear its notification immediately
  useEffect(() => {
    if (!selectedFriend) return;
    void markFriendMessagesAsRead(selectedFriend);
  }, [selectedFriend, markFriendMessagesAsRead]);

  const clearMatchingRequestNotification = useCallback(
    async (senderId: string) => {
      const targetReq = pendingRequests.find(
        (r) => (r.senderId ?? r.sender?.id) === senderId,
      );
      const senderUsername = targetReq?.sender?.username?.toLowerCase();

      const matchingNotif = notifications.find(
        (n) =>
          n.type === 'FRIEND_REQUEST' &&
          !n.title?.toLowerCase().startsWith('friend request declined') &&
          (n.senderId === senderId ||
            n.sender?.id === senderId ||
            (senderUsername &&
              (n.title?.toLowerCase().includes(senderUsername) ||
                n.message?.toLowerCase().includes(senderUsername)))),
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
    await loadFriendsData(true);
  };

  const handleRejectRequest = async (senderId: string) => {
    await dmService.respondToFriendRequest({ senderId, status: 'REJECTED' });
    await clearMatchingRequestNotification(senderId);
    await loadFriendsData(true);
  };

  const handleCancelOrRemove = async (friendshipId: string) => {
    await dmService.cancelOrRemoveFriendship(friendshipId);
    await loadFriendsData(true);
  };

  const existingFriendIds = useMemo(
    () => new Set(friends.map((entry) => entry.friend.id)),
    [friends],
  );

  const pendingUserIds = useMemo(() => {
    const ids = new Set<string>();
    if (!user?.id) return ids;
    for (const req of pendingRequests) {
      const otherId =
        req.senderId === user.id ? req.receiverId : req.senderId;
      if (otherId) ids.add(otherId);
    }
    return ids;
  }, [pendingRequests, user?.id]);

  if (!user) return null;

  return (
    <div className="flex h-[calc(100vh-8rem)] w-full overflow-hidden bg-[#080C14] text-slate-100">
      <div className={selectedFriend ? 'hidden md:flex' : 'flex w-full md:w-auto'}>
        <FriendsSidebar
          currentUserId={user.id}
          friends={friends}
          pendingRequests={pendingRequests}
          initialTab={searchParams.get('tab') === 'pending' ? 'PENDING' : 'FRIENDS'}
          onlineUsers={onlineUsers}
          selectedFriendId={selectedFriend?.id ?? null}
          unreadCountsByFriendId={unreadCountsByFriendId}
          isLoading={isLoading}
          onRetryLoad={rosterLoadFailed ? () => void loadFriendsData(false) : undefined}
          onSelectFriend={handleSelectFriend}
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
          onBackMobile={handleCloseFriend}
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
        pendingUserIds={pendingUserIds}
        onClose={() => setIsAddModalOpen(false)}
        onRequestSent={() => void loadFriendsData(true)}
      />
    </div>
  );
}
