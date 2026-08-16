import { apiFetch } from './client'
import { PageResponse } from './video'

export interface FollowToggleResponse {
  channel_id: string
  following: boolean
  followers_count: number
}

export interface ChannelSummary {
  id: string
  username: string
  avatar: string
}

export const followApi = {
  // Toggles following the given channel (user) for the current logged-in
  // viewer. Requires auth — the backend rejects with 401 if not logged in.
  toggleFollow: (channelId: string) =>
    apiFetch<FollowToggleResponse>(`/channels/${channelId}/follow`, {
      method: 'POST',
    }),

  // Paginated list of channels the current logged-in viewer follows.
  listFollowing: (page = 1, limit = 20) =>
    apiFetch<PageResponse<ChannelSummary>>(`/user/following?page=${page}&limit=${limit}`),
}
