import { apiFetch } from './client'

// VideoCreator mirrors the nested creator object from the backend VideoResponse DTO.
export interface VideoCreator {
  id: string
  name: string
  avatar: string
}

export interface BackendVideoResponse {
  duration_seconds?: number
  position_seconds?: number
  completed?: boolean
  replay_session_id?: string
  replay_started_at?: string
  id: string
  creator: VideoCreator
  title: string
  description: string
  category: string
  status: string
  visibility: string
  hls_url: string
  thumbnail_url: string
  duration: string
  is_reel: boolean
  views: number
  likes_count: number
  is_liked: boolean
  is_saved: boolean
  created_at: string
  updated_at: string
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

export interface RecommendedVideoItem {
  video: BackendVideoResponse
  predicted_score: number
}

export interface CommentItem {
  id: string
  video_id: string
  user: { id: string; name: string; avatar: string }
  content: string
  parent_id?: string
  reply_count: number
  like_count: number
  is_liked: boolean
  created_at: string
}

export interface CommentPageResponse extends PageResponse<CommentItem> {
  total_all_count: number
}

export interface WatchProgress { position_seconds: number; completed: boolean; version: string }

export const videoApi = {
  getProgress: (id: string) => apiFetch<WatchProgress>(`/videos/${id}/progress`, { signal: AbortSignal.timeout(5000) }),
  getPublicVideos: (page = 1, limit = 10, category = '', q = '') => {
    const query = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(category ? { category } : {}),
      ...(q ? { q } : {}),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos?${query}`)
  },

  // Ranks public videos by view count over a recent window ("24h" or "7d")
  // instead of lifetime total views, so a video getting a real burst of
  // attention right now can surface ahead of an old one that merely
  // accumulated more views over time.
  getTrending: (window: '24h' | '7d' = '24h', page = 1, limit = 10) => {
    const query = new URLSearchParams({
      window,
      page: page.toString(),
      limit: limit.toString(),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos/trending?${query}`)
  },

  // Reels feed — short-form (is_reel=true) videos ranked by the same
  // recent-window trending mechanism as getTrending, falling back to newest
  // reels by recency when there's no ranking data yet.
  getReels: (window: '24h' | '7d' = '7d', page = 1, limit = 10) => {
    const query = new URLSearchParams({
      window,
      page: page.toString(),
      limit: limit.toString(),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos/reels?${query}`)
  },

  getVideosByCreator: (creatorId: string, page = 1, limit = 20, category = '') => {
    const query = new URLSearchParams({
      user_id: creatorId,
      page: page.toString(),
      limit: limit.toString(),
      ...(category ? { category } : {}),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos?${query}`)
  },

  getChannelDetails: (channelId: string) =>
    apiFetch<{
      id: string
      username: string
      email: string
      avatar: string
      bio: string
      subscribers_count: number
      is_following: boolean
      total_videos: number
      total_views: number
      created_at: string
    }>(`/channels/${channelId}`),

  // Personalized "for you" feed (Matrix Factorization + SGD). When the
  // caller has no interaction history yet (cold start), server-side ranking
  // falls back to trending-by-views, boosted toward categories the user
  // picked during onboarding (PUT /user/preferences) if any were set.
  getPersonalizedFeed: (page = 1, limit = 12) =>
    apiFetch<PageResponse<RecommendedVideoItem>>(
      `/videos/feed/personalized?page=${page}&limit=${limit}`
    ),

  // Paginated watch history for the current logged-in viewer, most recently
  // watched first. Requires auth.
  getWatchHistory: (page = 1, limit = 12) =>
    apiFetch<PageResponse<BackendVideoResponse>>(
      `/user/history?page=${page}&limit=${limit}`
    ),

  getVideoByID: (id: string) => apiFetch<BackendVideoResponse>(`/videos/${id}`),

  createUploadUrl: (data: {
    title: string
    description?: string
    category: string
    file_name: string
    visibility?: string
    thumbnail_url?: string
    duration?: string
    is_reel?: boolean
  }) =>
    apiFetch<{ video_id: string; upload_url: string; raw_s3_key: string }>(
      '/studio/upload-url',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  // Presigned PUT URL for an avatar/thumbnail/post image, plus the permanent
  // public URL it will be served from (public bucket, readable anonymously).
  createImageUploadUrl: (file_name: string) =>
    apiFetch<{ upload_url: string; public_url: string }>('/uploads/image-url', {
      method: 'POST',
      body: JSON.stringify({ file_name }),
    }),

  confirmUpload: (video_id: string) =>
    apiFetch<BackendVideoResponse>('/studio/confirm-upload', {
      method: 'POST',
      body: JSON.stringify({ video_id }),
    }),

  getStudioVideos: (page = 1, limit = 10, query = '') =>
    apiFetch<PageResponse<BackendVideoResponse>>(
      `/studio/videos?page=${page}&limit=${limit}${query ? `&q=${encodeURIComponent(query)}` : ''}`
    ),

  publishVideo: (id: string) =>
    apiFetch<BackendVideoResponse>(`/studio/videos/${id}/publish`, {
      method: 'POST',
    }),

  retryTranscode: (id: string) =>
    apiFetch<BackendVideoResponse>(`/studio/videos/${id}/retry`, {
      method: 'POST',
    }),

  updateVideo: (
    id: string,
    data: {
      title?: string
      description?: string
      category?: string
      visibility?: string
      thumbnail_url?: string
    }
  ) =>
    apiFetch<BackendVideoResponse>(`/studio/videos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateThumbnail: (id: string, thumbnail_url: string) =>
    apiFetch<BackendVideoResponse>(`/studio/videos/${id}/thumbnail`, {
      method: 'PUT',
      body: JSON.stringify({ thumbnail_url }),
    }),

  // Uploads a bilingual (English required, Vietnamese optional) WebVTT
  // subtitle track, replacing any previous one for this video.
  uploadSubtitles: (id: string, vttEn: string, vttVi?: string) =>
    apiFetch<{ success: boolean }>(`/studio/videos/${id}/subtitles`, {
      method: 'POST',
      body: JSON.stringify({ vtt_en: vttEn, vtt_vi: vttVi || '' }),
    }),

  deleteVideo: (id: string) =>
    apiFetch<{ message: string }>(`/studio/videos/${id}`, {
      method: 'DELETE',
    }),

  // Starts a view session when playback begins; the returned one-time
  // ticket is redeemed by recordView after min_watch_seconds of watching
  // (the backend checks the wait on its own clock).
  startViewSession: (id: string) =>
    apiFetch<{ ticket: string; min_watch_seconds: number }>(
      `/videos/${id}/view-session`,
      { method: 'POST' }
    ),

  recordView: (id: string, ticket: string) =>
    apiFetch<{ video_id: string; recorded: boolean; total_views: number }>(
      `/videos/${id}/views`,
      { method: 'POST', body: JSON.stringify({ ticket }) }
    ),

  toggleLike: (id: string) =>
    apiFetch<{ video_id: string; liked: boolean; total_likes: number }>(
      `/videos/${id}/like`,
      { method: 'POST' }
    ),

  toggleSave: (id: string) =>
    apiFetch<{ video_id: string; saved: boolean }>(
      `/videos/${id}/save`,
      { method: 'POST' }
    ),

  getSavedVideos: (page = 1, limit = 12) =>
    apiFetch<PageResponse<BackendVideoResponse>>(
      `/user/saved?page=${page}&limit=${limit}`
    ),

  getComments: (id: string, page = 1, limit = 10) =>
    apiFetch<CommentPageResponse>(
      `/videos/${id}/comments?page=${page}&limit=${limit}`
    ),

  getCommentReplies: (parentId: string, page = 1, limit = 10) =>
    apiFetch<PageResponse<CommentItem>>(
      `/comments/${parentId}/replies?page=${page}&limit=${limit}`
    ),

  createComment: (id: string, content: string, parentId?: string) =>
    apiFetch<CommentItem>(`/videos/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, ...(parentId ? { parent_id: parentId } : {}) }),
    }),

  toggleCommentLike: (commentId: string) =>
    apiFetch<{ comment_id: string; liked: boolean; total_likes: number }>(
      `/comments/${commentId}/like`,
      { method: 'POST' }
    ),
}

