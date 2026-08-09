'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Play, Users } from 'lucide-react'
import { images, liveStreams as mockLiveStreams, videos as mockVideos } from '@/src/lib/mock-data'
import { VideoCard } from '@/src/components/common/video-card'
import { SectionTitle } from '@/src/components/common/section-title'
import { LiveBadge } from '@/src/components/common/live-badge'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { livestreamApi } from '@/src/lib/api/livestream'
import { VideoItem } from '@/src/types'

export function HomeView() {
  const router = useRouter()
  const [videoItems, setVideoItems] = useState<VideoItem[]>(mockVideos)

  useEffect(() => {
    const sampleImages = [
      images.space,
      images.camera,
      images.city,
      images.desk,
      images.ocean,
      images.studio,
      images.gaming,
    ]

    videoApi
      .getPublicVideos(1, 12)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped: VideoItem[] = res.data.map((v: BackendVideoResponse, idx: number) => ({
            id: v.id,
            title: v.title,
            creator: 'Streamer Pro',
            avatar: 'SP',
            image: v.thumbnail_url || sampleImages[idx % sampleImages.length],
            views: `${v.views || 0}`,
            time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
            duration: v.duration || '12:45',
            category: v.category || 'Film',
          }))
          setVideoItems(mapped)
        }
      })
      .catch((err) => console.error('Failed to load backend videos:', err))
  }, [])

  const handleWatch = (id: string) => {
    router.push(`/watch/${id}`)
  }

  const handleWatchLive = (id: string) => {
    router.push(`/live/${id}`)
  }

  return (
    <div className="home-view">
      {/* Desktop Hero Banner */}
      <section className="hero hero-desktop">
        <img src={images.space} alt="Exploring the edge of the universe" />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="eyebrow hero-eyebrow">Featured live stream</span>
          <h1>
            Go further.
            <br />
            <em>Look closer.</em>
          </h1>
          <p>Join Luna Chen as she explores the mysteries hiding beyond our atmosphere.</p>
          <div className="hero-actions">
            <button
              className="coral-button"
              onClick={() => handleWatchLive(mockLiveStreams[0].id)}
            >
              <Play size={16} fill="currentColor" /> Watch live
            </button>
            <button
              className="glass-button"
              onClick={() => router.push('/channels')}
            >
              <Users size={16} /> Explore channels
            </button>
          </div>
        </div>
        <div className="hero-meta">
          <LiveBadge />
          <span>24.8K viewers</span>
          <span>Science</span>
        </div>
      </section>

      {/* Mobile Native Featured Card */}
      <section className="mobile-featured-card">
        <div className="mobile-featured-thumb" onClick={() => handleWatchLive(mockLiveStreams[0].id)}>
          <img src={images.space} alt="Exploring the edge of the universe" />
          <div className="mobile-featured-badge">
            <LiveBadge />
          </div>
          <span className="mobile-featured-viewers">24.8K viewers</span>
        </div>
        <div className="mobile-featured-body">
          <div className="mobile-featured-tag">Featured stream</div>
          <h2 onClick={() => handleWatchLive(mockLiveStreams[0].id)}>
            Exploring the edge of the universe
          </h2>
          <p>Luna Chen · Science</p>
          <button
            className="coral-button mobile-watch-btn"
            onClick={() => handleWatchLive(mockLiveStreams[0].id)}
          >
            <Play size={16} fill="currentColor" /> Watch stream now
          </button>
        </div>
      </section>

      <section>
        <SectionTitle
          eyebrow="Happening now"
          title="Live channels"
          action="View all"
          onActionClick={() => router.push('/channels')}
        />
        <div className="live-grid">
          {mockLiveStreams.map((item) => (
            <VideoCard
              key={item.id}
              item={item}
              onClick={() => handleWatchLive(item.id)}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionTitle
          eyebrow="Curated for you"
          title="Fresh from the community"
          action="Browse all"
        />
        <div className="video-grid">
          {videoItems.map((item) => (
            <VideoCard
              key={item.id}
              item={item}
              onClick={() => handleWatch(item.id)}
            />
          ))}
        </div>
      </section>

      <section className="categories">
        <SectionTitle eyebrow="Find your thing" title="Browse categories" />
        <div className="category-row">
          {['Gaming', 'Music', 'Science', 'Travel', 'Film', 'Lifestyle'].map(
            (cat, i) => (
              <button key={cat} className={`category-tile cat-${i}`}>
                <span>{cat}</span>
                <small>{[128, 84, 62, 49, 36, 28][i]} channels live</small>
              </button>
            )
          )}
        </div>
      </section>
    </div>
  )
}
