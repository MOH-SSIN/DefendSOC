import { apiFetch } from '@/lib/api';
import type {
  ChatMessage,
  DmSessionPayload,
  FriendDmPreview,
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
  getUserProfile(userId: string, signal: AbortSignal) {
    return apiFetch<OperatorProfile>(`${USERS_API}/${encodeURIComponent(userId)}/profile`, { signal });
  },

  // ================= SEARCH USERS =================
  async searchUser(query: string, signal?: AbortSignal): Promise<OperatorProfile[]> {
    const raw = await apiFetch<
      ApiEnvelope<OperatorProfile[]> | OperatorProfile[]
    >(`${USERS_API}/search?search=${encodeURIComponent(query)}`, {
      method: 'GET',
      signal,
    });

    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },

  // ================= FRIENDS =================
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
        const friend =
          row.senderId === currentUserId ? row.receiver : row.sender;
        if (!friend) return null;
        return { friendshipId: row.id, friend };
      })
      .filter((entry): entry is FriendEntry => entry !== null);
  },

  async getFriendDmPreviews(): Promise<FriendDmPreview[]> {
    const raw = await apiFetch<
      ApiEnvelope<{ previews: FriendDmPreview[] }> | { previews: FriendDmPreview[] }
    >(`${CHAT_API}/friend-dm-previews`, { method: 'GET' });
    const payload = unwrapData(raw);
    return Array.isArray(payload?.previews) ? payload.previews : [];
  },

  // ================= PENDING REQUESTS =================
  async getPendingRequests(): Promise<FriendshipRecord[]> {
    const raw = await apiFetch<
      ApiEnvelope<FriendshipRecord[]> | FriendshipRecord[]
    >(`${FRIENDS_API}/requests`, {
      method: 'GET',
    });

    const list = unwrapData(raw);
    return Array.isArray(list) ? list : [];
  },

  // ================== SEND FRIEND REQUEST =================
  async sendFriendRequest(
    input: string | { receiverId: string; message?: string },
    message?: string,
  ) {
    const body =
      typeof input === 'string'
        ? { receiverId: input, ...(message ? { message } : {}) }
        : input;

    return apiFetch<{
      success: boolean;
      message?: string;
      data?: FriendshipRecord;
    }>(`${FRIENDS_API}/requests`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // ================== RESPOND TO FRIEND REQUEST =================
  async respondToFriendRequest(payload: RespondFriendRequestPayload) {
    return apiFetch<{
      success: boolean;
      message?: string;
      status?: 'ACCEPTED' | 'REJECTED';
      friendshipId?: string;
      channelId?: string;
    }>(`${FRIENDS_API}/friend-request-respond`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ================== CANCEL OR REMOVE FRIENDSHIP =================
  async cancelOrRemoveFriendship(friendshipId: string) {
    return apiFetch<{
      success: boolean;
      friendshipId?: string;
      channelId?: string | null;
      previousStatus?: string;
    }>(
      `${FRIENDS_API}/friend-request-delete/${encodeURIComponent(friendshipId)}`,
      {
        method: 'POST',
      },
    );
  },

  // ================= RESOLVE SENDER ID From NOTIFICATION =================
  async resolveSenderIdFromNotification(notification: {
    senderId?: string | null;
    referenceId?: string | null;
    sender?: { id: string; username: string } | null;
    title?: string;
  }): Promise<string> {
    if (notification.senderId) return notification.senderId;
    if (notification.sender?.id) return notification.sender.id;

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

  // ==================== DIRECT & WORKSPACE CHANNELS ====================
  async openGlobalDmChannel(targetId: string): Promise<DmSessionPayload> {
    const raw = await apiFetch<
      ApiEnvelope<DmSessionPayload> | DmSessionPayload
    >(`${CHAT_API}/dm-chat-channel?targetId=${encodeURIComponent(targetId)}`, {
      method: 'GET',
    });

    const payload = unwrapData(raw);
    return {
      channelId: payload.channelId ?? payload.channel?.id ?? '',
      channel: payload.channel,
      messages: Array.isArray(payload.messages) ? payload.messages : [],
    };
  },

  async openWorkspaceDmChannel(
    targetId: string,
    workspaceId: string,
    signal?: AbortSignal,
  ): Promise<DmSessionPayload> {
    const params = new URLSearchParams({ targetId, workspaceId });
    const raw = await apiFetch<
      ApiEnvelope<DmSessionPayload> | DmSessionPayload
    >(`${CHAT_API}/dm-chat-channel?${params.toString()}`, {
      method: 'GET',
      signal,
    });

    const payload = unwrapData(raw);
    return {
      channelId: payload.channelId ?? payload.channel?.id ?? '',
      channel: payload.channel,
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
