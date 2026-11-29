import { apiFetch } from '@/lib/api';
import type {
  ChatMessage,
  FriendEntry,
  FriendshipRecord,
  OperatorProfile,
  RespondFriendRequestPayload,
} from '../types/friends-dms.types';

const FRIENDS_API = '/api/v1/friends';
const CHAT_API = '/api/v1/chat';
const USERS_API = '/api/v1/users';

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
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
  // ================= USER SEARCH (AddFriendModal) =================
  async searchUser(query: string): Promise<OperatorProfile[]> {
    const raw = await apiFetch<
      ApiEnvelope<OperatorProfile[]> | OperatorProfile[]
    >(`${USERS_API}/search?search=${encodeURIComponent(query)}`, {
      method: 'GET',
    });

    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },

  // ================= FRIENDSHIPS & REQUESTS =================
  async getAcceptedFriends(currentUserId: string): Promise<FriendEntry[]> {
    const raw = await apiFetch<
      ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[]
    >(FRIENDS_API, {
      method: 'GET',
    });

    const rows = unwrapData(raw);
    if (!Array.isArray(rows)) return [];

    return rows
      .map((row): FriendEntry | null => {
        const friend: OperatorProfile | undefined =
          row.senderId === currentUserId ? row.receiver : row.sender;
        if (!friend) return null;
        return { friendshipId: row.id, friend };
      })
      .filter((entry): entry is FriendEntry => entry !== null);
  },

  async getPendingRequests(): Promise<FriendshipRecord[]> {
    const raw = await apiFetch<
      ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[]
    >(`${FRIENDS_API}/requests`, {
      method: 'GET',
    });

    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },

  async sendFriendRequest(receiverId: string, message?: string) {
    return apiFetch<ApiEnvelope<FriendshipRecord>>(`${FRIENDS_API}/requests`, {
      method: 'POST',
      body: JSON.stringify({
        receiverId,
        ...(message ? { message } : {}),
      }),
    });
  },

  async respondToFriendRequest(payload: RespondFriendRequestPayload) {
    return apiFetch<{ success: boolean; message?: string; channelId?: string }>(
      `${FRIENDS_API}/requests/respond`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  async cancelOrRemoveFriendship(friendshipId: string) {
    return apiFetch<{ success: boolean; message?: string }>(
      `${FRIENDS_API}/${encodeURIComponent(friendshipId)}`,
      {
        method: 'DELETE',
      },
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
          req.sender?.username.toLowerCase() === targetUsername,
      );
      if (matched) return matched.senderId;
    }

    const inboundPending = pendingRequests.filter(
      (req) => req.status === 'PENDING',
    );
    if (inboundPending.length === 1) {
      return inboundPending[0].senderId;
    }

    throw new Error('Could not locate matching pending friend request.');
  },

  // ================= DIRECT & WORKSPACE CHANNELS =================
  async openGlobalDmChannel(
    targetId: string,
  ): Promise<{ channelId: string; messages: ChatMessage[] }> {
    const raw = await apiFetch<
      | ApiEnvelope<{ channelId: string; messages: ChatMessage[] }>
      | { channelId: string; messages: ChatMessage[] }
    >(`${CHAT_API}/dm-chat-channel?targetId=${encodeURIComponent(targetId)}`, {
      method: 'GET',
    });

    const payload = unwrapData(raw);
    return {
      channelId: payload.channelId,
      messages: Array.isArray(payload.messages) ? payload.messages : [],
    };
  },

  async openWorkspaceDmChannel(
    targetId: string,
    workspaceId: string,
  ): Promise<{ channelId: string; messages: ChatMessage[] }> {
    const params = new URLSearchParams({ targetId, workspaceId });
    const raw = await apiFetch<
      | ApiEnvelope<{ channelId: string; messages: ChatMessage[] }>
      | { channelId: string; messages: ChatMessage[] }
    >(`${CHAT_API}/dm-chat-channel?${params.toString()}`, {
      method: 'GET',
    });

    const payload = unwrapData(raw);
    return {
      channelId: payload.channelId,
      messages: Array.isArray(payload.messages) ? payload.messages : [],
    };
  },

  async getOlderMessages(
    channelId: string,
    cursorMessageId: string,
    limit = 30,
  ): Promise<ChatMessage[]> {
    const params = new URLSearchParams({
      limit: String(limit),
      cursor: cursorMessageId,
    });

    const raw = await apiFetch<ApiEnvelope<ChatMessage[]> | ChatMessage[]>(
      `${CHAT_API}/channels/${encodeURIComponent(channelId)}/messages?${params.toString()}`,
      {
        method: 'GET',
      },
    );

    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },
};