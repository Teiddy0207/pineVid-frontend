import { apiFetch } from './client'
import { PageResponse } from './video'

export interface CategoryStat {
  category: string
  video_count: number
}

export interface SystemDashboard {
  total_videos: number
  active_livestreams: number
  active_workers: number
  total_viewers: number
  total_channels: number
  active_channels: number
  banned_channels: number
  category_breakdown: CategoryStat[]
}

export interface WorkerStatus {
  worker_id: string
  status: string
  current_job?: string
  cpu_usage: number
  ram_usage: number
}

export interface AdminUser {
  id: string
  username: string
  email: string
  avatar: string
  role: string
  is_banned: boolean
  created_at: string
}

export interface GenericResponse<T> {
  success: boolean
  message?: string
  data: T
}

export const adminApi = {
  getDashboard: () =>
    apiFetch<GenericResponse<SystemDashboard>>('/admin/dashboard'),

  getWorkers: () =>
    apiFetch<GenericResponse<WorkerStatus[]>>('/admin/workers'),

  banStream: (streamId: string) =>
    apiFetch<{ success: boolean; message: string }>(
      `/admin/streams/${streamId}/ban`,
      { method: 'POST' }
    ),

  unbanStream: (streamId: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/streams/${streamId}/unban`, {
      method: 'POST',
    }),

  banVideo: (videoId: string) =>
    apiFetch<{ success: boolean; message: string }>(
      `/admin/videos/${videoId}/ban`,
      { method: 'POST' }
    ),

  listUsers: (page = 1, limit = 20) =>
    apiFetch<PageResponse<AdminUser>>(`/admin/users?page=${page}&limit=${limit}`),

  banUser: (userId: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/users/${userId}/ban`, {
      method: 'POST',
    }),

  unbanUser: (userId: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/users/${userId}/unban`, {
      method: 'POST',
    }),
}
