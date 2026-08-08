import { apiFetch } from './client'

export interface SystemDashboard {
  total_videos: number
  active_livestreams: number
  active_workers: number
  total_viewers: number
  bandwidth_usage_gb: number
}

export interface WorkerStatus {
  worker_id: string
  status: string
  current_job?: string
  cpu_usage: number
  ram_usage: number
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

  banVideo: (videoId: string) =>
    apiFetch<{ success: boolean; message: string }>(
      `/admin/videos/${videoId}/ban`,
      { method: 'POST' }
    ),
}
