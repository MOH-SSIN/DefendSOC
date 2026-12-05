import type { AppNotification } from '../types/notification.types';
import { apiFetch } from '@/lib/api';

const API_BASE = '/api/v1/notifications';

interface ApiResponse<T> {
  data?: T;
  success?: boolean;
}

export const notificationService = {
  async getAll(): Promise<AppNotification[]> {
    const payload = await apiFetch<ApiResponse<AppNotification[]> | AppNotification[]>(`${API_BASE}/all`);
    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload.data) ? payload.data : [];
  },

  async getUnread(): Promise<AppNotification[]> {
    const payload = await apiFetch<ApiResponse<AppNotification[]> | AppNotification[]>(`${API_BASE}/unread`);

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
};
