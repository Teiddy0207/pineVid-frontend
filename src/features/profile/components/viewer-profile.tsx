'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Edit3 } from 'lucide-react'
import { videos } from '@/src/lib/mock-data'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { VideoCard } from '@/src/components/common/video-card'

export function ViewerProfile() {
  const router = useRouter()

  return (
    <div className="content-view">
      <div className="profile-hero">
        <Avatar text="NT" size="large" />
        <div>
          <p className="eyebrow">Your profile</p>
          <h1>Nguyen Tran</h1>
          <p>@nguyentran · Joined August 2025</p>
        </div>
        <button className="outline-small">
          <Edit3 size={14} /> Edit profile
        </button>
      </div>

      <div className="profile-tabs">
        <button className="active">Watch history</button>
        <button>
          Following <span>12</span>
        </button>
        <button>
          Saved videos <span>8</span>
        </button>
      </div>

      <SectionTitle eyebrow="Recently watched" title="Pick up where you left off" />
      <div className="video-grid">
        {videos.map((v) => (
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
