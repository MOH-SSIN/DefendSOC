import type {
  ChatMessage,
  DirectChannel,
  DmSessionPayload,
  FriendRosterEntry,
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
  async getPendingRequests(): Promise<FriendshipRecord[]> {
    const response = await fetch(`${FRIENDS_API}/requests`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch friend requests');
    }

    const raw: ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[] =
      await response.json();
    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },

  async getAcceptedFriends(currentUserId: string): Promise<FriendRosterEntry[]> {
    // 1. Primary endpoint: GET /api/v1/friends
    const primaryRes = await fetch(FRIENDS_API, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (primaryRes.ok) {
      const raw = await primaryRes.json();
      const list = unwrapData<unknown[]>(raw);
      if (Array.isArray(list)) {
        return list.map((item: unknown) => {
          const record = item as FriendshipRecord & OperatorProfile;
          // Shape A: FriendshipRecord containing sender & receiver
          if (record.sender && record.receiver) {
            const friend =
              record.senderId === currentUserId
                ? record.receiver
                : record.sender;
            return { friendshipId: record.id, friend };
          }
          // Shape B: Direct OperatorProfile object
          return { friend: record };
        });
      }
    }

    // 2. Fallback: derive accepted friends from GET /api/v1/friends/requests
    const allRequests = await this.getPendingRequests();
    return allRequests
      .filter((r) => r.status === 'ACCEPTED')
      .map((r) => {
        const friend =
          r.senderId === currentUserId ? r.receiver : r.sender;
        return {
          friendshipId: r.id,
          friend: friend ?? {
            id: r.senderId === currentUserId ? r.receiverId : r.senderId,
            username: 'Operator',
            avatarUrl: null,
          },
        };
      });
  },

  async searchOperators(query: string): Promise<OperatorProfile[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const response = await fetch(
      `${USERS_API}/search?search=${encodeURIComponent(trimmed)}`,
      {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      }
    );

    if (!response.ok) {
      return [];
    }

    const raw = await response.json();
    const list = unwrapData<OperatorProfile[]>(raw);
    return Array.isArray(list) ? list : [];
  },

  async sendFriendRequest(
    targetId: string,
    message?: string
  ): Promise<{ success: boolean; message?: string }> {
    const response = await fetch(`${FRIENDS_API}/friend-request-send`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetId,
        ...(message?.trim() ? { message: message.trim() } : {}),
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.message || 'Unable to send friend request');
    }

    return data;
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
    const response = await fetch(`${FRIENDS_API}/friend-request-respond`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        data?.message || `Failed to ${payload.status.toLowerCase()} request`
      );
    }

    return data;
  },

  async removeOrCancelFriendship(friendshipId: string): Promise<void> {
    const response = await fetch(
      `${FRIENDS_API}/friend-request-delete/${friendshipId}`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      }
    );

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data?.message || 'Failed to update roster connection');
    }
  },

  async openGlobalDmChannel(targetUserId: string): Promise<DmSessionPayload> {
    const response = await fetch(
      `${CHAT_API}/dm-chat-channel?targetId=${encodeURIComponent(targetUserId)}`,
      {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      }
    );

    const raw = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(raw?.message || 'Unable to initialize encrypted DM room');
    }

    // Handles { channelData, messages } from ChatController.getDmChatChannel
    const channelObj: DirectChannel = raw.channelData ?? raw.channel ?? raw;
    const resolvedId = channelObj.channelId || channelObj.id;

    const rawMessages: ChatMessage[] = Array.isArray(raw.messages)
      ? raw.messages
      : [];

    // Ensure chronological order (oldest -> newest)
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
    const response = await fetch(
      `${CHAT_API}/channels/${encodeURIComponent(channelId)}/messages?page=${page}&limit=${limit}`,
      {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      }
    );

    if (!response.ok) {
      return [];
    }

    const raw = await response.json();
    const list = unwrapData<ChatMessage[]>(raw);
    if (!Array.isArray(list)) return [];

    return [...list].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  },
};