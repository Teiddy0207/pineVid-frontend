import { apiFetch } from './client'
import { PageResponse } from './video'

export interface BackendLivestreamResponse {
  id: string
  user_id: string
  title: string
  category: string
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

  sendChatMessage: (id: string, username: string, text: string, avatar = 'U') =>
    apiFetch<{ success: boolean }>(`/live/streams/${id}/chat`, {
      method: 'POST',
      body: JSON.stringify({ username, avatar, text }),
    }),
}
