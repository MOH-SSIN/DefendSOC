import type { AppNotification } from '../types/notification.types';
import { apiFetch } from '@/lib/api';

const API_BASE = '/api/v1/notifications';
const DELETE_BATCH_SIZE = 1000;

export const NOTIFICATION_HISTORY_UPDATED_EVENT = 'defendsoc:notification-history-updated';

interface ApiResponse<T> {
  data?: T;
  success?: boolean;
}

export const notificationService = {
  async getAll(signal?: AbortSignal): Promise<AppNotification[]> {
    const payload = await apiFetch<ApiResponse<AppNotification[]> | AppNotification[]>(`${API_BASE}/all`, { signal });
    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload.data) ? payload.data : [];
  },

  async getUnread(signal?: AbortSignal): Promise<AppNotification[]> {
    const payload = await apiFetch<ApiResponse<AppNotification[]> | AppNotification[]>(`${API_BASE}/unread`, { signal });

    // Supports both raw array responses and { data, success } wrapped responses
    if (Array.isArray(payload)) {
      return payload;
    }
    return Array.isArray(payload.data) ? payload.data : [];
  },

  async markAsRead(notificationId: string): Promise<void> {
    await apiFetch<ApiResponse<AppNotification>>(`${API_BASE}/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
    });
  },

  async deleteByIds(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids)];
    for (let start = 0; start < uniqueIds.length; start += DELETE_BATCH_SIZE) {
      await apiFetch(`${API_BASE}/selected`, {
        method: 'DELETE',
        body: JSON.stringify({ ids: uniqueIds.slice(start, start + DELETE_BATCH_SIZE) }),
      });
    }
  },

  async deleteAll(): Promise<void> {
    await apiFetch(`${API_BASE}/all`, { method: 'DELETE' });
  },
};
