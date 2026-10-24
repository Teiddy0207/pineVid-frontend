export type Role = 'viewer' | 'streamer'

export type ViewMode =
  | 'home'
  | 'watch'
  | 'channels'
  | 'auth'
  | 'profile'
  | 'dashboard'
  | 'upload'
  | 'live-settings'
  | 'videos'

export interface VideoItem {
  duration_seconds?: number
  position_seconds?: number
  completed?: boolean
  id: string
  title: string
  creator: string
  avatar: string
  avatarUrl?: string
  avatar_url?: string
  image: string
  views: string
  time: string
  duration: string
  category: string
  live?: boolean
  viewers?: string
  hls_url?: string
  hlsUrl?: string
}

export interface ChannelItem {
  id: string
  name: string
  handle: string
  avatar: string
  followers: string
  live: boolean
  category: string
  color: string
}

export type JobStatusType = 'Complete' | 'Transcoding' | 'Queued' | string
