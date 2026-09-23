import { apiFetch } from './client';

export interface NotificationItem {
  id: string;
  user_id: string;
  sender: { id: string; name: string; avatar: string };
  type: 'live_start' | 'new_video' | 'new_post';
  title: string;
  message: string;
  target_url: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  data: NotificationItem[];
  pagination: {
    total_items: number;
    total_pages: number;
    current_page: number;
    limit: number;
  };
  unread_count: number;
}

// All three go through apiFetch so an expired access token is refreshed
// transparently like every other API call.
export async function fetchNotifications(page = 1, limit = 10): Promise<NotificationListResponse> {
  return apiFetch<NotificationListResponse>(`/notifications?page=${page}&limit=${limit}`);
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  return apiFetch(`/notifications/${id}/read`, { method: 'POST' })
    .then(() => true)
    .catch(() => false);
}

export async function markAllNotificationsAsRead(): Promise<boolean> {
  return apiFetch('/notifications/read-all', { method: 'POST' })
    .then(() => true)
    .catch(() => false);
}
