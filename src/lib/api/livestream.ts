import { apiFetch } from './client'
import { PageResponse } from './video'

export interface BackendLivestreamResponse {
  id: string
  streamer: { id: string; name: string; avatar: string; followers_count: number }
  title: string
  category: string
  thumbnail_url?: string
  is_live: boolean
  hls_url: string
  viewers_count: number
  started_at?: string
}

export interface StreamKeyResponse {
  livestream_id: string
  server_url: string
  stream_key: string
  is_live: boolean
  started_at?: string
  viewers_count: number
}

export interface LiveSession {
  id: string
  livestream_id: string
  title: string
  thumbnail_url: string
  category: string
  started_at: string
  ended_at?: string
  replay_video_id?: string
  duration_secs?: number
  // Aggregated by the live-agg worker (a few seconds behind while live).
  hearts: number
  chat_messages: number
  unique_chatters: number
}

export interface ChatMessageResponse {
  stream_id: string
  type: string
  user: { name: string; avatar: string }
  text: string
  value?: number
  created_at: string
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

  // Updates the authenticated streamer's own livestream row (title/category
  // and cover image — no id param needed, the backend resolves it from the JWT).
  updateStreamInfo: (data: { title?: string; category?: string; thumbnail_url?: string }) =>
    apiFetch<BackendLivestreamResponse>('/studio/live/info', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Lets the streamer explicitly end their broadcast from Studio.
  endStream: () =>
    apiFetch<{ success: boolean }>('/studio/live/end', { method: 'POST' }),

  // Returns past broadcast sessions for a given livestream (channel) ID.
  listSessions: (livestreamId: string, page = 1, limit = 20) => {
    const query = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    return apiFetch<PageResponse<LiveSession>>(`/live/streams/${livestreamId}/sessions?${query}`)
  },

  // Returns the persisted chat log for a past session.
  getSessionChatHistory: (sessionId: string, page = 1, limit = 100) => {
    const query = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    return apiFetch<PageResponse<ChatMessageResponse>>(
      `/live/sessions/${sessionId}/chat?${query}`
    )
  },

  // Requires login; the backend attaches the sender's account name/avatar.
  sendChatMessage: (id: string, text: string) =>
    apiFetch<{ success: boolean }>(`/live/streams/${id}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // Sends a real heart/reaction to the stream. Backend increments a running
  // total (not a per-user toggle) and returns the authoritative new total.
  heartStream: (id: string) =>
    apiFetch<{ stream_id: string; total_hearts: number }>(`/live/streams/${id}/heart`, {
      method: 'POST',
    }),
}

