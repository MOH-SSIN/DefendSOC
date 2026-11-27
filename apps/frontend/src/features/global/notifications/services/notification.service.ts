import type { AppNotification } from '../types/notification.types';

const API_BASE = '/api/v1/notifications';

interface ApiResponse<T> {
  data?: T;
  success?: boolean;
}

export const notificationService = {
  async getUnread(): Promise<AppNotification[]> {
    const response = await fetch(`${API_BASE}/unread`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch unread notifications');
    }

    const payload: ApiResponse<AppNotification[]> | AppNotification[] =
      await response.json();

    // Supports both raw array responses and { data, success } wrapped responses
    if (Array.isArray(payload)) {
      return payload;
    }
    return Array.isArray(payload.data) ? payload.data : [];
  },

  async markAsRead(notificationId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/${notificationId}/read`, {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to mark notification as read');
    }
  },
};