'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3 } from 'lucide-react'
import { videos } from '@/src/lib/mock-data'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'
import { authApi, UserProfile } from '@/src/lib/api/auth'

export function ViewerProfile() {
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [activeTab, setActiveTab] = useState<'history' | 'following' | 'saved'>('history')

  useEffect(() => {
    authApi
      .getProfile()
      .then((data) => setProfile(data))
      .catch((err) => console.error('Failed to load profile:', err))
  }, [])

  const username = profile?.username || 'Streamer Pro'
  const email = profile?.email || 'streamer@pipevid.com'
  const initials = username.slice(0, 2).toUpperCase()

  const displayedVideos = activeTab === 'saved' ? videos.slice(0, 2) : videos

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
          Following <span>12</span>
        </button>
        <button
          className={activeTab === 'saved' ? 'active' : ''}
          onClick={() => setActiveTab('saved')}
        >
          Saved videos <span>8</span>
        </button>
      </div>

      <SectionTitle
        eyebrow={activeTab === 'history' ? 'Recently watched' : activeTab === 'following' ? 'Subscribed channels' : 'Bookmarked content'}
        title={activeTab === 'history' ? 'Pick up where you left off' : activeTab === 'following' ? 'Creators you follow' : 'Your saved playlist'}
      />
      
      <div className="video-grid">
        {displayedVideos.map((v) => (
          <VideoCard
            key={v.id}
            item={v}
            onClick={() => router.push(`/watch/${v.id}`)}
          />
        ))}
      </div>
    </div>
  )
}
