import { apiFetch } from './client'

export interface BackendVideoResponse {
  id: string
  user_id: string
  title: string
  description: string
  category: string
  status: string
  visibility: string
  hls_url: string
  thumbnail_url: string
  duration: string
  views: number
  created_at: string
}

export interface PageResponse<T> {
  success: boolean
  data: T[]
  pagination: {
    total_items: number
    total_pages: number
    current_page: number
    limit: number
  }
}

export const videoApi = {
  getPublicVideos: (page = 1, limit = 10, category = '') => {
    const query = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(category ? { category } : {}),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos?${query}`)
  },

  getVideoByID: (id: string) => apiFetch<BackendVideoResponse>(`/videos/${id}`),

  createUploadUrl: (data: {
    title: string
    description?: string
    category: string
    file_name: string
    thumbnail_url?: string
    duration?: string
  }) =>
    apiFetch<{ video_id: string; upload_url: string; raw_s3_key: string }>(
      '/studio/upload-url',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  confirmUpload: (video_id: string) =>
    apiFetch<BackendVideoResponse>('/studio/confirm-upload', {
      method: 'POST',
      body: JSON.stringify({ video_id }),
    }),

  getStudioVideos: (page = 1, limit = 10) =>
    apiFetch<PageResponse<BackendVideoResponse>>(
      `/studio/videos?page=${page}&limit=${limit}`
    ),

  publishVideo: (id: string) =>
    apiFetch<BackendVideoResponse>(`/studio/videos/${id}/publish`, {
      method: 'POST',
    }),

  recordView: (id: string) =>
    apiFetch<{ video_id: string; recorded: boolean; total_views: number }>(
      `/videos/${id}/views`,
      { method: 'POST' }
    ),
}
