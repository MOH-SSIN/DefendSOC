import { apiFetch } from '@/lib/api';
import type {
  ChatMessage,
  DirectChannel,
  DmSessionPayload,
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
  RespondFriendRequestPayload,
} from '../types/dm.types';

const FRIENDS_API = '/api/v1/friends';
const CHAT_API = '/api/v1/chat';
const USERS_API = '/api/v1/users';

interface ApiEnvelope<T> {
  data?: T;
  success?: boolean;
  message?: string;
}

function unwrapData<T>(payload: ApiEnvelope<T> | T): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    payload.data !== undefined
  ) {
    return payload.data;
  }
  return payload as T;
}

export const dmService = {
  // Pending friend requests "Pending"
  async getPendingRequests(): Promise<FriendshipRecord[]> {
    const raw = await apiFetch<ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[]>(
      `${FRIENDS_API}/requests/status?status=PENDING`
    );
    const friendships = unwrapData(raw);

    return Array.isArray(friendships) ? friendships : [];
  },

  // Accepted friends "Accepted"
  async getAcceptedFriends(currentUserId: string): Promise<FriendEntry[]> {
    const raw = await apiFetch<ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[]>(
      `${FRIENDS_API}/requests/status?status=ACCEPTED`
    );
    const friendships = unwrapData(raw);

    if (!Array.isArray(friendships)) return [];

    return friendships.flatMap((f) => {
      const friend = f.senderId === currentUserId ? f.receiver : f.sender;
      return friend ? [{ friendshipId: f.id, friend }] : [];
    });
  },
  // search for users
  async searchUser(query: string): Promise<OperatorProfile[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    try {
      const raw = await apiFetch<ApiEnvelope<OperatorProfile[]> | OperatorProfile[]>(
        `${USERS_API}/search?search=${encodeURIComponent(trimmed)}`
      );
      const list = unwrapData(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },
  // send friend request
  async sendFriendRequest(
    targetId: string,
    message?: string
  ): Promise<{ success: boolean; message?: string }> {
    return apiFetch<{ success: boolean; message?: string }>(
      `${FRIENDS_API}/friend-request-send`,
      {
        method: 'POST',
        body: JSON.stringify({
          targetId,
          ...(message?.trim() ? { message: message.trim() } : {}),
        }),
      }
    );
  },

  async resolveSenderIdFromNotification(notification: {
    senderId?: string | null;
    referenceId?: string | null;
    sender?: { id: string; username: string } | null;
    title?: string;
  }): Promise<string> {
    if (notification.senderId) return notification.senderId;
    if (notification.sender?.id) return notification.sender.id;
    if (notification.referenceId) return notification.referenceId;

    const match = notification.title?.match(/from\s+([^\s]+)$/i);
    const targetUsername = match?.[1]?.toLowerCase();

    const pendingRequests = await this.getPendingRequests();

    if (targetUsername) {
      const matched = pendingRequests.find(
        (req) =>
          req.status === 'PENDING' &&
          req.sender?.username.toLowerCase() === targetUsername
      );
      if (matched) return matched.senderId;
    }

    const inboundPending = pendingRequests.filter(
      (req) => req.status === 'PENDING'
    );
    if (inboundPending.length === 1) {
      return inboundPending[0].senderId;
    }

    throw new Error('Could not locate matching pending friend request.');
  },

  async respondToFriendRequest(
    payload: RespondFriendRequestPayload
  ): Promise<{ success: boolean; message?: string; channelId?: string }> {
    return apiFetch<{ success: boolean; message?: string; channelId?: string }>(
      `${FRIENDS_API}/friend-request-respond`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  async removeOrCancelFriendship(friendshipId: string): Promise<void> {
    await apiFetch<void>(`${FRIENDS_API}/friend-request-delete/${friendshipId}`, {
      method: 'POST',
    });
  },

  async openGlobalDmChannel(targetUserId: string): Promise<DmSessionPayload> {
    const raw = await apiFetch<{
      channelData?: DirectChannel;
      channel?: DirectChannel;
      messages?: ChatMessage[];
    } & DirectChannel>(
      `${CHAT_API}/dm-chat-channel?targetId=${encodeURIComponent(targetUserId)}`
    );

    const channelObj: DirectChannel = raw.channelData ?? raw.channel ?? raw;
    const resolvedId = channelObj.channelId || channelObj.id;
    const rawMessages: ChatMessage[] = Array.isArray(raw.messages)
      ? raw.messages
      : []; 

    const sortedMessages = [...rawMessages].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return {
      channel: {
        ...channelObj,
        id: resolvedId,
      },
      messages: sortedMessages,
    };
  },

  async getChannelMessages(
    channelId: string,
    page = 1,
    limit = 30
  ): Promise<ChatMessage[]> {
    try {
      const raw = await apiFetch<ApiEnvelope<ChatMessage[]> | ChatMessage[]>(
        `${CHAT_API}/channels/${encodeURIComponent(channelId)}/messages?page=${page}&limit=${limit}`
      );
      const list = unwrapData(raw);
      if (!Array.isArray(list)) return [];

      return [...list].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    } catch {
      return [];
    }
  },
};