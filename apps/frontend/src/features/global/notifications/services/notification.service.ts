import type { AppNotification } from '../types/notification.types';
import { apiFetch } from '@/lib/api';

const API_BASE = '/api/v1/notifications';
const NOTIFICATION_BATCH_SIZE = 1000;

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

  async markAsRead(ids: string[]): Promise<string[]> {
    const markedIds: string[] = [];
    for (let start = 0; start < ids.length; start += NOTIFICATION_BATCH_SIZE) {
      try {
        const payload = await apiFetch<{ data: string[] }>(`${API_BASE}/read`, {
          method: 'PATCH',
          body: JSON.stringify({ ids: ids.slice(start, start + NOTIFICATION_BATCH_SIZE) }),
        });
        markedIds.push(...payload.data);
      } catch (error) {
        console.error('Failed to mark notifications as read:', error);
        break;
      }
    }
    return markedIds;
  },

  async deleteByIds(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids)];
    for (let start = 0; start < uniqueIds.length; start += NOTIFICATION_BATCH_SIZE) {
      await apiFetch(`${API_BASE}/selected`, {
        method: 'DELETE',
        body: JSON.stringify({ ids: uniqueIds.slice(start, start + NOTIFICATION_BATCH_SIZE) }),
      });
    }
  },

  async deleteAll(): Promise<void> {
    await apiFetch(`${API_BASE}/all`, { method: 'DELETE' });
  },
};
