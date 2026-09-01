import { apiFetch } from './client'

// VideoCreator mirrors the nested creator object from the backend VideoResponse DTO.
export interface VideoCreator {
  id: string
  name: string
  avatar: string
}

export interface BackendVideoResponse {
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
  views: number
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
  created_at: string
}

export const videoApi = {
  getPublicVideos: (page = 1, limit = 10, category = '', q = '') => {
    const query = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(category ? { category } : {}),
      ...(q ? { q } : {}),
    })
    return apiFetch<PageResponse<BackendVideoResponse>>(`/videos?${query}`)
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

  // Personalized "for you" feed (Matrix Factorization + SGD). Falls back to a
  // trending-by-views ordering server-side when the caller is anonymous or
  // has no interaction history yet (cold start).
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

  recordView: (id: string) =>
    apiFetch<{ video_id: string; recorded: boolean; total_views: number }>(
      `/videos/${id}/views`,
      { method: 'POST' }
    ),

  toggleLike: (id: string) =>
    apiFetch<{ video_id: string; liked: boolean; total_likes: number }>(
      `/videos/${id}/like`,
      { method: 'POST' }
    ),

  getComments: (id: string, page = 1, limit = 10) =>
    apiFetch<PageResponse<CommentItem>>(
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
}

