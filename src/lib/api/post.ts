import { apiFetch } from './client'
import { PageResponse } from './video'

// PostItem mirrors the backend's response.PostResponse DTO exactly (see
// backend/internal/controller/restapi/v1/response/post.go).
export interface PostItem {
  id: string
  author: { id: string; name: string; avatar: string }
  content: string
  image_url?: string
  like_count: number
  is_liked: boolean
  created_at: string
}

export const postApi = {
  // Publishes a wall post for the currently logged-in user. imageUrl should
  // already be a hosted URL (upload it first via uploadImageToMinIO).
  createPost: (content: string, imageUrl?: string) =>
    apiFetch<PostItem>('/posts', {
      method: 'POST',
      body: JSON.stringify({ content, ...(imageUrl ? { image_url: imageUrl } : {}) }),
    }),

  // Lists one user's posts, newest first — the "post half" of their wall,
  // meant to be merged with that same user's videos (getVideosByCreator) and
  // sorted by created_at for the unified /channels/:id timeline.
  listUserPosts: (userId: string, page = 1, limit = 20) =>
    apiFetch<PageResponse<PostItem>>(`/channels/${userId}/posts?page=${page}&limit=${limit}`),

  togglePostLike: (postId: string) =>
    apiFetch<{ post_id: string; liked: boolean; total_likes: number }>(`/posts/${postId}/like`, {
      method: 'POST',
    }),

  deletePost: (postId: string) =>
    apiFetch<{ success: boolean }>(`/posts/${postId}`, { method: 'DELETE' }),
}
