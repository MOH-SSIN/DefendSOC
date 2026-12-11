import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareLock } from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { showToast } from '@/components/ui/toast';
import type { User } from '@/features/auth/types/auth.types';
import { isNotificationFromFriend } from '@/features/global/notifications/utils/groupNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { AddFriendModal } from '../components/AddFriendModal';
import { DirectChatPane } from '../components/DirectChatPane';
import { FriendsSidebar } from '../components/FriendsSidebar';
import { dmService } from '../services/friends-dms.service';
import type {
  FriendEntry,
  FriendDmPreview,
  FriendshipRecord,
  OperatorProfile,
} from '../types/friends-dms.types';

export function DMPage() {
  const { user } = useAuth();
  if (!user) return null;

  return <DMPageContent key={user.id} user={user} />;
}

function DMPageContent({ user }: { user: User }) {
  const userId = user.id;
  const {
    socket,
    isConnected,
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
    refreshNotifications,
  } = useSocket();

  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [friendDmPreviews, setFriendDmPreviews] = useState<
    Record<string, FriendDmPreview>
  >({});
  const [pendingRequests, setPendingRequests] = useState<FriendshipRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [rosterLoadFailed, setRosterLoadFailed] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const requestedFriendId = searchParams.get('friendId')?.trim() ?? '';
  const requestedFriendUsername =
    searchParams.get('friendUsername')?.trim().toLowerCase() ?? '';
  const requestedSearchUsername = searchParams.get('findUser')?.trim() ?? '';
  const searchedUser = state?.searchedUser as OperatorProfile | undefined;
  const initialSearchUser = searchedUser && searchedUser.username === requestedSearchUsername && searchedUser.id !== userId
    ? searchedUser
    : undefined;
  const searchedUserId = initialSearchUser?.id;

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

    if (requestedSearchUsername) {
      return friends.find(({ friend }) => (
        searchedUserId ? friend.id === searchedUserId : friend.username === requestedSearchUsername
      ))?.friend ?? null;
    }

    return null;
  }, [friends, requestedFriendId, requestedFriendUsername, requestedSearchUsername, searchedUserId]);

  const hasPendingSearchUser = Boolean(requestedSearchUsername) && pendingRequests.some((request) => {
    const isOutgoing = request.senderId === userId;
    if (searchedUserId) return (isOutgoing ? request.receiverId : request.senderId) === searchedUserId;
    return (isOutgoing ? request.receiver : request.sender)?.username === requestedSearchUsername;
  });
  const showSearchModal = Boolean(requestedSearchUsername)
    && requestedSearchUsername !== user.username
    && !selectedFriend
    && !hasPendingSearchUser
    && !isLoading
    && !rosterLoadFailed;

  useEffect(() => {
    if (!requestedSearchUsername || (!selectedFriend && !hasPendingSearchUser)) return;

    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('findUser');
      if (selectedFriend) {
        next.set('friendId', selectedFriend.id);
        next.delete('friendUsername');
      } else {
        next.set('tab', 'pending');
      }
      return next;
    }, { replace: true });
  }, [hasPendingSearchUser, requestedSearchUsername, selectedFriend, setSearchParams]);

  const loadFriendsData = useCallback((silent = false) => {
    return Promise.all([
      dmService.getAcceptedFriends(userId),
      dmService.getPendingRequests(),
    ])
      .then(([accepted, pending]) => {
        setFriends(accepted);
        setPendingRequests(pending);
        setRosterLoadFailed(false);

        if (accepted.length === 0) setFriendDmPreviews({});
      })
      .catch((err) => {
        console.error('Failed to sync DM roster:', err);
        if (!silent) {
          setRosterLoadFailed(true);
          showToast.error(err instanceof Error ? err.message : 'Could not load your friends.', 'friends-roster');
        }
      })
      .finally(() => {
        if (!silent) setIsLoading(false);
      });
  }, [userId]);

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
    if (friends.length === 0) return;
    let cancelled = false;

    void dmService
      .getFriendDmPreviews()
      .then((previews) => {
        if (cancelled) return;
        const acceptedFriendIds = new Set(
          friends.map((entry) => entry.friend.id),
        );
        const fetchedPreviews = previews
          .filter((preview) => acceptedFriendIds.has(preview.friendId))
          .map((preview) => [preview.friendId, preview] as const);

        setFriendDmPreviews((current) => {
          const next = Object.fromEntries(fetchedPreviews) as Record<
            string,
            FriendDmPreview
          >;
          for (const [friendId, currentPreview] of Object.entries(current)) {
            if (!acceptedFriendIds.has(friendId)) continue;
            const currentMessage = currentPreview.lastMessage;
            const fetchedMessage = next[friendId]?.lastMessage;
            if (
              currentMessage &&
              (!fetchedMessage ||
                Date.parse(currentMessage.createdAt) >
                  Date.parse(fetchedMessage.createdAt))
            ) {
              next[friendId] = {
                ...currentPreview,
                channelId:
                  currentPreview.channelId ?? next[friendId]?.channelId ?? null,
              };
            }
          }
          return next;
        });
      })
      .catch((err) => {
        console.error('Failed to load friend DM previews:', err);
        if (!cancelled) setFriendDmPreviews({});
      });

    return () => {
      cancelled = true;
    };
  }, [friends]);

  useEffect(() => {
    if (!socket) return;

    const handleIncomingMessage = (message: {
      id: string;
      channelId: string;
      senderId: string;
      content: string;
      createdAt: string;
    }) => {
      if (!message?.channelId) return;
      setFriendDmPreviews((current) => {
        const friendId = Object.keys(current).find(
          (id) => current[id]?.channelId === message.channelId,
        );
        if (!friendId) return current;

        const previous = current[friendId]?.lastMessage;
        if (
          previous &&
          Date.parse(previous.createdAt) > Date.parse(message.createdAt)
        ) {
          return current;
        }

        return {
          ...current,
          [friendId]: {
            ...current[friendId],
            lastMessage: {
              senderId: message.senderId,
              content: message.content,
              createdAt: message.createdAt,
            },
          },
        };
      });
    };

    socket.on('new_message', handleIncomingMessage);
    socket.on('message.sent', handleIncomingMessage);
    return () => {
      socket.off('new_message', handleIncomingMessage);
      socket.off('message.sent', handleIncomingMessage);
    };
  }, [socket]);

  const lastMessagePreviewsByFriendId = useMemo(() => {
    const previews: Record<string, string> = {};
    for (const [friendId, preview] of Object.entries(friendDmPreviews)) {
      const message = preview.lastMessage;
      if (!message) {
        previews[friendId] = 'No messages yet';
      } else {
        previews[friendId] = `${message.senderId === userId ? 'You: ' : ''}${message.content}`;
      }
    }
    return previews;
  }, [friendDmPreviews, userId]);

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
          next.delete('findUser');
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
        next.delete('findUser');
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
    for (const req of pendingRequests) {
      const otherId =
        req.senderId === userId ? req.receiverId : req.senderId;
      if (otherId) ids.add(otherId);
    }
    return ids;
  }, [pendingRequests, userId]);

  return (
    <div className="flex min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#080C14] text-slate-100">
      <div className={selectedFriend ? 'hidden shrink-0 md:flex' : 'flex w-full shrink-0 md:w-auto'}>
        <FriendsSidebar
          currentUserId={user.id}
          friends={friends}
          pendingRequests={pendingRequests}
          initialTab={hasPendingSearchUser || searchParams.get('tab') === 'pending' ? 'PENDING' : 'FRIENDS'}
          onlineUsers={onlineUsers}
          selectedFriendId={selectedFriend?.id ?? null}
          unreadCountsByFriendId={unreadCountsByFriendId}
          lastMessagePreviewsByFriendId={lastMessagePreviewsByFriendId}
          isLoading={isLoading}
          onRetryLoad={rosterLoadFailed ? () => {
            setIsLoading(true);
            void loadFriendsData();
          } : undefined}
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
        <div className="hidden min-w-0 flex-1 flex-col items-center justify-center px-6 text-center text-slate-500 md:flex">
          <span className="mb-4 grid size-12 place-items-center rounded-xl border border-cyan-500/15 bg-cyan-500/[0.06] text-cyan-300">
            <MessageSquareLock size={21} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-slate-300">
            Select a friend to open an encrypted channel
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Messages are persisted and delivered in real time over WSS
          </p>
        </div>
      )}

      {(isAddModalOpen || showSearchModal) && (
        <AddFriendModal
          key={showSearchModal ? requestedSearchUsername : 'manual-add'}
          initialQuery={showSearchModal ? requestedSearchUsername : undefined}
          initialUser={showSearchModal ? initialSearchUser : undefined}
          currentUserId={user.id}
          existingFriendIds={existingFriendIds}
          pendingUserIds={pendingUserIds}
          onClose={() => {
            setIsAddModalOpen(false);
            if (!showSearchModal) return;
            setSearchParams((current) => {
              const next = new URLSearchParams(current);
              next.delete('findUser');
              return next;
            }, { replace: true });
          }}
          onRequestSent={() => void loadFriendsData(true)}
        />
      )}
    </div>
  );
}
