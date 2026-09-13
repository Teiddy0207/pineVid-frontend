'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Play, Users, Radio, Film, Search, X } from 'lucide-react'
import { VideoCard } from '@/src/components/common/video-card'
import { SectionTitle } from '@/src/components/common/section-title'
import { LiveBadge } from '@/src/components/common/live-badge'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { livestreamApi } from '@/src/lib/api/livestream'
import { VideoItem } from '@/src/types'
import { formatViews, formatRelativeTime } from '@/src/lib/utils/format'

const CATEGORIES = ['Gaming', 'Music', 'Science', 'Travel', 'Film', 'Lifestyle']
const FEED_PAGE_SIZE = 12

function toVideoItem(v: BackendVideoResponse): VideoItem {
  return {
    id: v.id,
    title: v.title,
    creator: v.creator?.name || 'Người tạo',
    avatar: v.creator?.name ? v.creator.name.slice(0, 2).toUpperCase() : 'CR',
    avatarUrl: v.creator?.avatar || '',
    image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
    views: formatViews(v.views),
    time: formatRelativeTime(v.created_at),
    duration: v.duration && v.duration !== '00:00' ? v.duration : '03:45',
    category: v.category || 'Film',
  }
}

function SkeletonGrid({ count = 8, className = 'video-grid' }: { count?: number; className?: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton-card" key={i}>
          <div className="skeleton-thumb" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      ))}
    </div>
  )
}

export function HomeView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchQuery = searchParams ? searchParams.get('q') || '' : ''
  const activeCategory = searchParams ? searchParams.get('category') || '' : ''

  const [videoItems, setVideoItems] = useState<VideoItem[]>([])
  const [liveStreamItems, setLiveStreamItems] = useState<VideoItem[]>([])
  const [trendingItems, setTrendingItems] = useState<VideoItem[]>([])
  const [searchResults, setSearchResults] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [feedPage, setFeedPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const sentinelRef = useRef<HTMLDivElement>(null)

  // Fetches just the live-streams strip — split out from the main feed
  // effect so it can also be polled on its own cadence (see below) without
  // re-triggering the video feed/search loading state.
  const fetchLiveStreams = useCallback(() => {
    return livestreamApi
      .getActiveStreams(1, 10)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped: VideoItem[] = res.data.map((item) => ({
            id: item.id,
            title: item.title || 'Buổi phát trực tiếp',
            creator: item.streamer?.name || 'Người phát trực tiếp',
            avatar: item.streamer?.name ? item.streamer.name.slice(0, 2).toUpperCase() : 'SP',
            avatarUrl: item.streamer?.avatar || '',
            image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
            views: formatViews(item.viewers_count),
            time: 'Đang phát trực tiếp',
            duration: 'Trực tiếp',
            category: item.category || 'Tổng hợp',
            live: item.is_live,
            viewers: formatViews(item.viewers_count),
            hls_url: item.hls_url,
          }))
          setLiveStreamItems(mapped)
        } else {
          setLiveStreamItems([])
        }
      })
      .catch((err) => console.error('Failed to load backend streams:', err))
  }, [])

  useEffect(() => {
    setLoading(true)
    setFeedPage(1)
    setHasMore(true)

    // If query string q is present, perform search
    if (searchQuery.trim()) {
      videoApi
        .getPublicVideos(1, 24, '', searchQuery.trim())
        .then((res) => {
          if (res && res.data) setSearchResults(res.data.map(toVideoItem))
        })
        .catch((err) => console.error('Failed to search videos:', err))
        .finally(() => setLoading(false))
      return
    }

    // Otherwise fetch the feed (personalized, or category-filtered) & live streams
    const feedFetch = activeCategory
      ? videoApi.getPublicVideos(1, FEED_PAGE_SIZE, activeCategory)
      : videoApi.getPersonalizedFeed(1, FEED_PAGE_SIZE)

    const fetchVideos = feedFetch
      .then((res: any) => {
        if (res.data && res.data.length > 0) {
          const rawVideos: BackendVideoResponse[] = activeCategory
            ? res.data
            : res.data.map((r: any) => r.video)
          setVideoItems(rawVideos.map(toVideoItem))
          setHasMore(res.pagination ? res.pagination.total_pages > 1 : rawVideos.length >= FEED_PAGE_SIZE)
        } else {
          setVideoItems([])
          setHasMore(false)
        }
      })
      .catch((err) => console.error('Failed to load feed:', err))

    const fetchStreams = fetchLiveStreams()

    Promise.allSettled([fetchVideos, fetchStreams]).finally(() => setLoading(false))
  }, [searchQuery, activeCategory])

  // Only needed to fill the "nobody's live" slot, so fetch it once no live
  // streams came back — not on every load, and not duplicating the main
  // feed's own request.
  useEffect(() => {
    if (loading || liveStreamItems.length > 0) return
    videoApi
      .getTrending('24h', 1, 4)
      .then((res) => {
        if (res && res.data) setTrendingItems(res.data.map(toVideoItem))
      })
      .catch((err) => console.error('Failed to load trending videos:', err))
  }, [loading, liveStreamItems.length])

  // Polls the live-streams list on its own cadence so "Kênh đang trực tiếp"
  // reflects streamers going live/offline while someone is browsing, instead
  // of only updating on a full page reload.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchLiveStreams()
    }, 20000)
    return () => clearInterval(interval)
  }, [])

  const loadMoreFeed = useCallback(() => {
    if (loadingMore || !hasMore || searchQuery.trim()) return
    const nextPage = feedPage + 1
    setLoadingMore(true)

    const feedFetch = activeCategory
      ? videoApi.getPublicVideos(nextPage, FEED_PAGE_SIZE, activeCategory)
      : videoApi.getPersonalizedFeed(nextPage, FEED_PAGE_SIZE)

    feedFetch
      .then((res: any) => {
        const rawVideos: BackendVideoResponse[] = activeCategory
          ? res.data || []
          : (res.data || []).map((r: any) => r.video)
        if (rawVideos.length > 0) {
          setVideoItems((prev) => [...prev, ...rawVideos.map(toVideoItem)])
          setFeedPage(nextPage)
        }
        setHasMore(res.pagination ? nextPage < res.pagination.total_pages : rawVideos.length >= FEED_PAGE_SIZE)
      })
      .catch((err) => console.error('Failed to load more videos:', err))
      .finally(() => setLoadingMore(false))
  }, [activeCategory, feedPage, hasMore, loadingMore, searchQuery])

  // Infinite scroll: observe a sentinel below the feed grid.
  useEffect(() => {
    if (searchQuery.trim()) return
    const node = sentinelRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMoreFeed()
      },
      { rootMargin: '400px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loadMoreFeed, searchQuery])

  const handleWatch = (id: string) => {
    router.push(`/watch/${id}`)
  }

  const handleWatchLive = (id: string) => {
    router.push(`/live/${id}`)
  }

  const handleCategoryClick = (cat: string) => {
    if (activeCategory === cat) {
      router.push('/')
    } else {
      router.push(`/?category=${encodeURIComponent(cat)}`)
    }
  }

  const featuredStream = liveStreamItems[0]

  return (
    <div className="home-view">
      {searchQuery.trim() ? (
        <section className="mt-4 space-y-6">
          <div className="flex items-center justify-between bg-zinc-900/80 border border-white/10 p-4 rounded-2xl">
            <div>
              <div className="text-xs font-semibold text-coral flex items-center gap-1.5">
                <Search size={14} /> Kết quả tìm kiếm
              </div>
              <h1 className="text-xl font-bold text-white mt-0.5">
                Kết quả tìm kiếm cho "{searchQuery}" ({searchResults.length})
              </h1>
            </div>
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors"
            >
              <X size={14} /> Xóa tìm kiếm
            </button>
          </div>

          {loading ? (
            <SkeletonGrid />
          ) : searchResults.length > 0 ? (
            <div className="video-grid">
              {searchResults.map((item) => (
                <VideoCard key={item.id} item={item} onClick={() => handleWatch(item.id)} />
              ))}
            </div>
          ) : (
            <div className="p-12 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center space-y-2">
              <Search size={36} className="text-zinc-500 mb-1" />
              <h3 className="text-white font-semibold text-sm">Không tìm thấy video nào cho "{searchQuery}"</h3>
              <p className="text-xs text-zinc-400 max-w-sm">
                Hãy thử tìm kiếm với từ khóa khác hoặc xem các danh mục bên dưới.
              </p>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Desktop Hero Banner */}
          {!loading && featuredStream ? (
            <>
              <section className="hero hero-desktop">
                <img src={featuredStream.image} alt={featuredStream.title} />
                <div className="hero-shade" />
                <div className="hero-content">
                  <span className="eyebrow hero-eyebrow">Luồng trực tiếp nổi bật</span>
                  <h1>{featuredStream.title}</h1>
                  <p>Người phát: {featuredStream.creator} · Danh mục: {featuredStream.category}</p>
                  <div className="hero-actions">
                    <button className="coral-button" onClick={() => handleWatchLive(featuredStream.id)}>
                      <Play size={16} fill="currentColor" /> Xem trực tiếp
                    </button>
                    <button className="glass-button" onClick={() => router.push('/channels')}>
                      <Users size={16} /> Khám phá kênh
                    </button>
                  </div>
                </div>
                <div className="hero-meta">
                  <LiveBadge />
                  <span>{featuredStream.viewers || '0'} người xem</span>
                  <span>{featuredStream.category}</span>
                </div>
              </section>

              {/* Mobile Native Featured Card */}
              <section className="mobile-featured-card">
                <div
                  className="mobile-featured-thumb"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleWatchLive(featuredStream.id)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleWatchLive(featuredStream.id)}
                >
                  <img src={featuredStream.image} alt={featuredStream.title} />
                  <div className="mobile-featured-badge">
                    <LiveBadge />
                  </div>
                  <span className="mobile-featured-viewers">{featuredStream.viewers || '0'} người xem</span>
                </div>
                <div className="mobile-featured-body">
                  <div className="mobile-featured-tag">Luồng nổi bật</div>
                  <h2
                    role="button"
                    tabIndex={0}
                    onClick={() => handleWatchLive(featuredStream.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleWatchLive(featuredStream.id)}
                  >
                    {featuredStream.title}
                  </h2>
                  <p>{featuredStream.creator} · {featuredStream.category}</p>
                  <button className="coral-button mobile-watch-btn" onClick={() => handleWatchLive(featuredStream.id)}>
                    <Play size={16} fill="currentColor" /> Xem ngay
                  </button>
                </div>
              </section>
            </>
          ) : null}

          <section className="mt-6">
            {loading ? (
              <>
                <SectionTitle eyebrow="Đang diễn ra" title="Kênh đang trực tiếp" />
                <SkeletonGrid count={4} className="live-grid" />
              </>
            ) : liveStreamItems.length > 0 ? (
              <>
                <SectionTitle
                  eyebrow="Đang diễn ra"
                  title="Kênh đang trực tiếp"
                  action="Xem tất cả"
                  onActionClick={() => router.push('/channels')}
                />
                <div className="live-grid">
                  {liveStreamItems.map((item) => (
                    <VideoCard key={item.id} item={item} onClick={() => handleWatchLive(item.id)} />
                  ))}
                </div>
              </>
            ) : trendingItems.length > 0 ? (
              // Nobody's live right now — instead of a dead empty box, fill
              // this slot with videos genuinely ranked by real view count in
              // the last 24h (GET /videos/trending), not just a preview of
              // the main feed below.
              <>
                <SectionTitle
                  eyebrow="Nổi bật hôm nay"
                  title="Xem nhiều nhất trong 24 giờ qua"
                  action="Bật livestream"
                  onActionClick={() => router.push('/live')}
                />
                <div className="live-grid">
                  {trendingItems.map((item) => (
                    <VideoCard key={item.id} item={item} onClick={() => handleWatch(item.id)} />
                  ))}
                </div>
              </>
            ) : (
              <>
                <SectionTitle eyebrow="Đang diễn ra" title="Kênh đang trực tiếp" />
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
              </>
            )}
          </section>

          <section className="mt-8">
            <SectionTitle
              eyebrow={activeCategory ? `Danh mục: ${activeCategory}` : 'Dành cho bạn'}
              title={activeCategory ? `Video trong ${activeCategory}` : 'Mới từ cộng đồng'}
              action={activeCategory ? 'Xóa bộ lọc' : hasMore ? 'Xem tất cả' : undefined}
              onActionClick={activeCategory ? () => router.push('/') : hasMore ? loadMoreFeed : undefined}
            />
            {loading ? (
              <SkeletonGrid />
            ) : videoItems.length > 0 ? (
              <>
                <div className="video-grid">
                  {videoItems.map((item) => (
                    <VideoCard key={item.id} item={item} onClick={() => handleWatch(item.id)} />
                  ))}
                </div>
                {loadingMore && <SkeletonGrid count={4} />}
                <div ref={sentinelRef} style={{ height: 1 }} />
              </>
            ) : (
              <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-4">
                <Film size={36} className="text-zinc-500 mb-3" />
                <h3 className="text-white font-semibold mb-1 text-sm">
                  {activeCategory ? `Chưa có video nào trong danh mục ${activeCategory}` : 'Chưa có video VOD nào trong kho dữ liệu'}
                </h3>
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
            <SectionTitle eyebrow="Tìm nội dung yêu thích" title="Khám phá danh mục" />
            <div className="category-row">
              {CATEGORIES.map((cat, i) => (
                <button
                  key={cat}
                  className={`category-tile cat-${i} ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => handleCategoryClick(cat)}
                  aria-pressed={activeCategory === cat}
                >
                  <span>{cat}</span>
                  <small>{activeCategory === cat ? 'Đang lọc — bấm để bỏ' : 'Danh mục'}</small>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
