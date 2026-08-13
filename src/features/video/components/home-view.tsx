'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Play, Users, Radio, Film, Search, X } from 'lucide-react'
import { VideoCard } from '@/src/components/common/video-card'
import { SectionTitle } from '@/src/components/common/section-title'
import { LiveBadge } from '@/src/components/common/live-badge'
import { videoApi } from '@/src/lib/api/video'
import { livestreamApi } from '@/src/lib/api/livestream'
import { VideoItem } from '@/src/types'

export function HomeView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchQuery = searchParams ? searchParams.get('q') || '' : ''

  const [videoItems, setVideoItems] = useState<VideoItem[]>([])
  const [liveStreamItems, setLiveStreamItems] = useState<VideoItem[]>([])
  const [searchResults, setSearchResults] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)

    // If query string q is present, perform search
    if (searchQuery.trim()) {
      videoApi
        .getPublicVideos(1, 24, '', searchQuery.trim())
        .then((res) => {
          if (res && res.data) {
            const mapped: VideoItem[] = res.data.map((v) => ({
              id: v.id,
              title: v.title,
              creator: v.creator?.name || 'Creator',
              avatar: v.creator?.name ? v.creator.name.slice(0, 2).toUpperCase() : 'CR',
              avatarUrl: v.creator?.avatar || '',
              image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
              views: `${v.views || 0}`,
              time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
              duration: v.duration && v.duration !== '00:00' ? v.duration : '03:45',
              category: v.category || 'Film',
            }))
            setSearchResults(mapped)
          }
        })
        .catch((err) => console.error('Failed to search videos:', err))
        .finally(() => setLoading(false))
      return
    }

    // Otherwise fetch regular personalized feed & live streams
    const fetchVideos = videoApi
      .getPersonalizedFeed(1, 12)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped: VideoItem[] = res.data.map(({ video: v }) => ({
            id: v.id,
            title: v.title,
            creator: v.creator?.name || 'Creator',
            avatar: v.creator?.name ? v.creator.name.slice(0, 2).toUpperCase() : 'CR',
            avatarUrl: v.creator?.avatar || '',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            views: `${v.views || 0}`,
            time: v.created_at ? new Date(v.created_at).toLocaleDateString() : 'Just now',
            duration: v.duration && v.duration !== '00:00' ? v.duration : '03:45',
            category: v.category || 'Film',
          }))
          setVideoItems(mapped)
        }
      })
      .catch((err) => console.error('Failed to load personalized feed:', err))

    // Fetch Live Streams from Backend DB
    const fetchStreams = livestreamApi
      .getActiveStreams(1, 10)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped: VideoItem[] = res.data.map((item) => ({
            id: item.id,
            title: item.title || 'Live Stream',
            creator: item.streamer?.name || 'Streamer Pro',
            avatar: item.streamer?.name ? item.streamer.name.slice(0, 2).toUpperCase() : 'SP',
            avatarUrl: item.streamer?.avatar || '',
            image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
            views: `${item.viewers_count || 0}`,
            time: 'Live now',
            duration: 'Live',
            category: item.category || 'General',
            live: item.is_live,
            viewers: `${item.viewers_count || 0}`,
            hls_url: item.hls_url,
          }))
          setLiveStreamItems(mapped)
        }
      })
      .catch((err) => console.error('Failed to load backend streams:', err))

    Promise.allSettled([fetchVideos, fetchStreams]).finally(() => setLoading(false))
  }, [searchQuery])

  const handleWatch = (id: string) => {
    router.push(`/watch/${id}`)
  }

  const handleWatchLive = (id: string) => {
    router.push(`/live/${id}`)
  }

  const featuredStream = liveStreamItems[0]

  return (
    <div className="home-view">
      {searchQuery.trim() ? (
        <section className="mt-4 space-y-6">
          <div className="flex items-center justify-between bg-zinc-900/80 border border-white/10 p-4 rounded-2xl">
            <div>
              <div className="text-xs font-semibold text-coral flex items-center gap-1.5">
                <Search size={14} /> Search Results
              </div>
              <h1 className="text-xl font-bold text-white mt-0.5">
                Showing results for "{searchQuery}" ({searchResults.length})
              </h1>
            </div>
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors"
            >
              <X size={14} /> Clear Search
            </button>
          </div>

          {searchResults.length > 0 ? (
            <div className="video-grid">
              {searchResults.map((item) => (
                <VideoCard
                  key={item.id}
                  item={item}
                  onClick={() => handleWatch(item.id)}
                />
              ))}
            </div>
          ) : (
            <div className="p-12 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center space-y-2">
              <Search size={36} className="text-zinc-500 mb-1" />
              <h3 className="text-white font-semibold text-sm">No videos found for "{searchQuery}"</h3>
              <p className="text-xs text-zinc-400 max-w-sm">
                Try searching with different keywords or browse categories below.
              </p>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Desktop Hero Banner */}
      {featuredStream ? (
        <>
          <section className="hero hero-desktop">
            <img src={featuredStream.image} alt={featuredStream.title} />
            <div className="hero-shade" />
            <div className="hero-content">
              <span className="eyebrow hero-eyebrow">Featured live stream</span>
              <h1>{featuredStream.title}</h1>
              <p>Streamer: {featuredStream.creator} · Category: {featuredStream.category}</p>
              <div className="hero-actions">
                <button
                  className="coral-button"
                  onClick={() => handleWatchLive(featuredStream.id)}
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
              <span>{featuredStream.viewers || '0'} viewers</span>
              <span>{featuredStream.category}</span>
            </div>
          </section>

          {/* Mobile Native Featured Card */}
          <section className="mobile-featured-card">
            <div className="mobile-featured-thumb" onClick={() => handleWatchLive(featuredStream.id)}>
              <img src={featuredStream.image} alt={featuredStream.title} />
              <div className="mobile-featured-badge">
                <LiveBadge />
              </div>
              <span className="mobile-featured-viewers">{featuredStream.viewers || '0'} viewers</span>
            </div>
            <div className="mobile-featured-body">
              <div className="mobile-featured-tag">Featured stream</div>
              <h2 onClick={() => handleWatchLive(featuredStream.id)}>
                {featuredStream.title}
              </h2>
              <p>{featuredStream.creator} · {featuredStream.category}</p>
              <button
                className="coral-button mobile-watch-btn"
                onClick={() => handleWatchLive(featuredStream.id)}
              >
                <Play size={16} fill="currentColor" /> Watch stream now
              </button>
            </div>
          </section>
        </>
      ) : null}

      <section className="mt-6">
        <SectionTitle
          eyebrow="Happening now"
          title="Live channels"
          action="View all"
          onActionClick={() => router.push('/channels')}
        />
        {liveStreamItems.length > 0 ? (
          <div className="live-grid">
            {liveStreamItems.map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                onClick={() => handleWatchLive(item.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
            <Radio size={36} className="text-zinc-500 mb-3 animate-pulse" />
            <h3 className="text-white font-semibold mb-1 text-sm">Chưa có luồng livestream nào đang phát</h3>
            <p className="text-xs text-zinc-400 max-w-sm mb-4">
              Hãy trở thành người đầu tiên phát sóng! Bạn có thể bật OBS Studio hoặc dùng Studio Go Live để kết nối.
            </p>
            <button
              onClick={() => router.push('/live')}
              className="coral-button px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-coral to-rose-500 text-white"
            >
              Bật Livestream Ngay
            </button>
          </div>
        )}
      </section>

      <section className="mt-8">
        <SectionTitle
          eyebrow="Curated for you"
          title="Fresh from the community"
          action="Browse all"
        />
        {videoItems.length > 0 ? (
          <div className="video-grid">
            {videoItems.map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                onClick={() => handleWatch(item.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
            <Film size={36} className="text-zinc-500 mb-3" />
            <h3 className="text-white font-semibold mb-1 text-sm">Chưa có video VOD nào trong kho dữ liệu</h3>
            <p className="text-xs text-zinc-400 max-w-sm mb-4">
              Hãy tải lên video đầu tiên của bạn để thử nghiệm Pipeline Transcode HLS tự động!
            </p>
            <button
              onClick={() => router.push('/upload')}
              className="glass-button px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 text-white border border-white/15"
            >
              Tải Video Lên
            </button>
          </div>
        )}
      </section>

      <section className="categories mt-8">
        <SectionTitle eyebrow="Find your thing" title="Browse categories" />
        <div className="category-row">
          {['Gaming', 'Music', 'Science', 'Travel', 'Film', 'Lifestyle'].map(
            (cat, i) => (
              <button key={cat} className={`category-tile cat-${i}`}>
                <span>{cat}</span>
                <small>Categories</small>
              </button>
            )
          )}
        </div>
      </section>
        </>
      )}
    </div>
  )
}
