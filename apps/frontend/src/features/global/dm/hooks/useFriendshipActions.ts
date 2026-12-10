import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast } from '@/components/ui/toast';
import { dmService } from '../services/friends-dms.service';
import type { OperatorProfile } from '../types/friends-dms.types';

const FRIENDS_UPDATED_EVENT = 'defendsoc:friends-updated';

export function useFriendshipActions(userId: string | undefined, enabled = true) {
  const queryClient = useQueryClient();
  const [pendingActionId, setPendingActionId] = useState<string>();
  const queryKey = ['friendships', userId];
  const canLoad = Boolean(userId) && enabled;

  const friendshipQuery = useQuery({
    queryKey,
    queryFn: async () => {
      if (!userId) return { friends: [], requests: [] };
      const [friends, requests] = await Promise.all([
        dmService.getAcceptedFriends(userId),
        dmService.getPendingRequests(),
      ]);
      return { friends, requests };
    },
    enabled: canLoad,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!userId) return;
    const refreshFriendships = () => {
      void queryClient.invalidateQueries({ queryKey: ['friendships', userId] });
    };
    window.addEventListener(FRIENDS_UPDATED_EVENT, refreshFriendships);
    return () => window.removeEventListener(FRIENDS_UPDATED_EVENT, refreshFriendships);
  }, [queryClient, userId]);

  function getFriendship(profileId: string) {
    const friend = friendshipQuery.data?.friends.find((entry) => entry.friend.id === profileId);
    const request = friendshipQuery.data?.requests.find((item) => (
      item.senderId === profileId || item.receiverId === profileId
    ));
    const incoming = request?.senderId === profileId;
    const label = friend
      ? 'Remove friend'
      : request
        ? incoming ? 'Accept friend request' : 'Cancel friend request'
        : 'Add friend';
    return { friend, request, incoming, label };
  }

  const friendshipStatus: 'loading' | 'error' | undefined = friendshipQuery.isPending || (friendshipQuery.isFetching && friendshipQuery.isError)
    ? 'loading'
    : friendshipQuery.isError ? 'error' : undefined;
  const actionsDisabled = !canLoad || Boolean(friendshipStatus || pendingActionId);

  async function updateFriendship(profile: Pick<OperatorProfile, 'id' | 'username'>) {
    if (actionsDisabled || profile.id === userId) return;
    const { friend, request, incoming } = getFriendship(profile.id);
    setPendingActionId(profile.id);

    try {
      if (friend) {
        if (!friend.friendshipId) throw new Error('Could not find this friendship.');
        await dmService.cancelOrRemoveFriendship(friend.friendshipId);
        showToast.success(`Removed ${profile.username} from your friends.`);
      } else if (request && incoming) {
        await dmService.respondToFriendRequest({ senderId: profile.id, status: 'ACCEPTED' });
        showToast.success(`You are now friends with ${profile.username}.`);
      } else if (request) {
        await dmService.cancelOrRemoveFriendship(request.id);
        showToast.success(`Cancelled the friend request to ${profile.username}.`);
      } else {
        await dmService.sendFriendRequest(profile.id);
        showToast.success(`Friend request sent to ${profile.username}.`);
      }

      window.dispatchEvent(new Event(FRIENDS_UPDATED_EVENT));
      await queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Could not update this friendship.');
    } finally {
      setPendingActionId(undefined);
    }
  }

  return {
    actionsDisabled,
    friendshipStatus,
    getFriendship,
    pendingActionId,
    retryFriendships: friendshipQuery.refetch,
    updateFriendship,
  };
}
