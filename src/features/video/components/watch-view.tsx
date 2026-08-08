'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Heart, Share2 } from 'lucide-react'
import { VideoItem } from '@/src/types'
import { liveStreams, videos } from '@/src/lib/mock-data'
import { Player } from '@/src/components/common/player'
import { LiveBadge } from '@/src/components/common/live-badge'
import { Avatar } from '@/src/components/common/avatar'
import { VideoCard } from '@/src/components/common/video-card'
import { SectionTitle } from '@/src/components/common/section-title'
import { ChatPanel } from '@/src/features/livestream/components/chat-panel'

interface WatchViewProps {
  id?: string
}

export function WatchView({ id }: WatchViewProps) {
  const router = useRouter()
  const allMedia = [...liveStreams, ...videos]
  const item: VideoItem = allMedia.find((v) => v.id === id) || liveStreams[0]

  return (
    <div className="watch-view">
      <button className="back-link" onClick={() => router.back()}>
        <ChevronLeft size={16} /> Back to browse
      </button>

      <div className="watch-grid">
        <div>
          <Player item={item} />
          <div className="watch-info">
            <div className="watch-title">
              <div>
                <div className="watch-kicker">
                  {item.live && <LiveBadge />} {item.category}
                </div>
                <h1>{item.title}</h1>
                <p>{item.views} views · Started 2 hours ago</p>
              </div>
              <div className="watch-actions">
                <button>
                  <Heart size={17} /> Like
                </button>
                <button>
                  <Share2 size={17} /> Share
                </button>
              </div>
            </div>

            <div className="creator-row">
              <Avatar text={item.avatar} size="large" />
              <div>
                <strong>{item.creator}</strong>
                <small>128K followers</small>
              </div>
              <button className="follow-button">Follow</button>
            </div>

            <p className="description">
              Welcome to the stream. Today we are going deeper than ever before,
              looking at the stories and science behind the things that shape our world.
            </p>
          </div>
        </div>

        <ChatPanel />
      </div>

      <section className="related">
        <SectionTitle eyebrow="Keep watching" title="You might also like" />
        <div className="video-grid">
          {videos.slice(0, 3).map((v) => (
            <VideoCard
              key={v.id}
              item={v}
              onClick={() => router.push(`/watch/${v.id}`)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
