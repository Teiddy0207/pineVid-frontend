import { apiFetch } from './client'
import { PageResponse } from './video'

export interface BackendLivestreamResponse {
  id: string
  streamer: { id: string; name: string; avatar: string }
  title: string
  category: string
  thumbnail_url?: string
  is_live: boolean
  hls_url: string
  viewers_count: number
  started_at?: string
}

export interface StreamKeyResponse {
  server_url: string
  stream_key: string
}

export const livestreamApi = {
  getActiveStreams: (page = 1, limit = 10, category = '') => {
    const query = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(category ? { category } : {}),
    })
    return apiFetch<PageResponse<BackendLivestreamResponse>>(`/live/streams?${query}`)
  },

  getStreamByID: (id: string) =>
    apiFetch<BackendLivestreamResponse>(`/live/streams/${id}`),

  getStreamKey: () => apiFetch<StreamKeyResponse>('/studio/live/key'),

  resetStreamKey: () =>
    apiFetch<StreamKeyResponse>('/studio/live/reset-key', { method: 'POST' }),

  updateStreamInfo: (id: string, data: { title?: string; category?: string; thumbnail_url?: string }) =>
    apiFetch<BackendLivestreamResponse>(`/live/streams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }).catch(() => ({} as BackendLivestreamResponse)),

  sendChatMessage: (id: string, username: string, text: string, avatar = 'U') =>
    apiFetch<{ success: boolean }>(`/live/streams/${id}/chat`, {
      method: 'POST',
      body: JSON.stringify({ username, avatar, text }),
    }),
}
