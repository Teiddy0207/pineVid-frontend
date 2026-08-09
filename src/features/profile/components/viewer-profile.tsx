'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3, Film } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { VideoItem } from '@/src/types'

export function ViewerProfile() {
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [userVideos, setUserVideos] = useState<VideoItem[]>([])
  const [activeTab, setActiveTab] = useState<'history' | 'following' | 'saved'>('history')

  useEffect(() => {
    authApi
      .getProfile()
      .then((data) => setProfile(data))
      .catch((err) => console.error('Failed to load profile:', err))

    videoApi
      .getPublicVideos(1, 6)
      .then((res) => {
        if (res.data) {
          const mapped: VideoItem[] = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            creator: 'Streamer Pro',
            avatar: 'SP',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            views: `${v.views || 0}`,
            time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
            duration: v.duration || '12:45',
            category: v.category || 'Film',
          }))
          setUserVideos(mapped)
        }
      })
      .catch((err) => console.error('Failed to load profile videos:', err))
  }, [])

  const username = profile?.username || 'Streamer Pro'
  const email = profile?.email || 'streamer@pipevid.com'
  const initials = username.slice(0, 2).toUpperCase()

  return (
    <div className="content-view">
      <div className="profile-hero">
        <Avatar text={initials} size="large" />
        <div className="profile-meta">
          <p className="eyebrow">Your profile</p>
          <h1>{username}</h1>
          <p>@{email.split('@')[0]} · {profile?.created_at ? `Joined ${new Date(profile.created_at).toLocaleDateString()}` : 'Joined August 2026'}</p>
        </div>
        <button className="outline-small profile-edit-btn">
          <Edit3 size={14} /> Edit profile
        </button>
      </div>

      <div className="profile-tabs">
        <button
          className={activeTab === 'history' ? 'active' : ''}
          onClick={() => setActiveTab('history')}
        >
          Watch history
        </button>
        <button
          className={activeTab === 'following' ? 'active' : ''}
          onClick={() => setActiveTab('following')}
        >
          Following
        </button>
        <button
          className={activeTab === 'saved' ? 'active' : ''}
          onClick={() => setActiveTab('saved')}
        >
          Saved videos
        </button>
      </div>

      <SectionTitle
        eyebrow={activeTab === 'history' ? 'Recently watched' : activeTab === 'following' ? 'Subscribed channels' : 'Bookmarked content'}
        title={activeTab === 'history' ? 'Pick up where you left off' : activeTab === 'following' ? 'Creators you follow' : 'Your saved playlist'}
      />
      
      {userVideos.length > 0 ? (
        <div className="video-grid">
          {userVideos.map((v) => (
            <VideoCard
              key={v.id}
              item={v}
              onClick={() => router.push(`/watch/${v.id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
          <Film size={36} className="text-zinc-500 mb-3" />
          <h3 className="text-white font-semibold mb-1 text-sm">Chưa có hoạt động video nào</h3>
          <p className="text-xs text-zinc-400 max-w-sm mb-4">
            Hãy khám phá các video hấp dẫn trên PipeVid để lưu vào lịch sử xem của bạn.
          </p>
        </div>
      )}
    </div>
  )
}
