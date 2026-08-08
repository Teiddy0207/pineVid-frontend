'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Heart, Share2, Bookmark, MessageSquare, Info } from 'lucide-react'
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
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeMobileTab, setActiveMobileTab] = useState<'details' | 'chat'>('details')

  return (
    <div className="watch-view">
      <button className="back-link" onClick={() => router.back()}>
        <ChevronLeft size={16} /> Back to browse
      </button>

      <div className="watch-grid">
        <div className="watch-main-col">
          <Player item={item} />
          
          <div className="mobile-watch-tabs">
            <button
              className={activeMobileTab === 'details' ? 'active' : ''}
              onClick={() => setActiveMobileTab('details')}
            >
              <Info size={15} /> Details
            </button>
            <button
              className={activeMobileTab === 'chat' ? 'active' : ''}
              onClick={() => setActiveMobileTab('chat')}
            >
              <MessageSquare size={15} /> Live Chat
            </button>
          </div>

          <div className={`watch-info ${activeMobileTab === 'chat' ? 'hide-mobile' : ''}`}>
            <div className="watch-title">
              <div>
                <div className="watch-kicker">
                  {item.live && <LiveBadge />} {item.category}
                </div>
                <h1>{item.title}</h1>
                <p>{item.views} views · Started 2 hours ago</p>
              </div>
              <div className="watch-actions">
                <button
                  className={liked ? 'active-action' : ''}
                  onClick={() => setLiked(!liked)}
                >
                  <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Liked' : 'Like'}
                </button>
                <button
                  className={saved ? 'active-action' : ''}
                  onClick={() => setSaved(!saved)}
                >
                  <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
                </button>
                <button onClick={() => navigator.clipboard?.writeText?.(window.location.href)}>
                  <Share2 size={16} /> Share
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

        <div className={`watch-chat-col ${activeMobileTab === 'details' ? 'hide-mobile' : ''}`}>
          <ChatPanel />
        </div>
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
