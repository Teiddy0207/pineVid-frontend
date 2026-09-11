import { API_BASE_URL } from '../config';

export interface NotificationItem {
  id: string;
  user_id: string;
  sender: { id: string; name: string; avatar: string };
  type: 'live_start' | 'new_video';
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

export async function fetchNotifications(token: string, page = 1, limit = 10): Promise<NotificationListResponse> {
  const res = await fetch(`${API_BASE_URL}/v1/notifications?page=${page}&limit=${limit}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch notifications');
  }

  return res.json();
}

export async function markNotificationAsRead(token: string, id: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/v1/notifications/${id}/read`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.ok;
}

export async function markAllNotificationsAsRead(token: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/v1/notifications/read-all`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.ok;
}
