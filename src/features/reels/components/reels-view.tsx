'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Bookmark, Volume2, VolumeX, Plus, Loader2, X, Film } from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { getAuthToken } from '@/src/lib/api/client'
import { Player } from '@/src/components/common/player'
import { Avatar } from '@/src/components/common/avatar'
import { useToast } from '@/src/components/common/toast-provider'
import { ReelUploadModal } from './reel-upload-modal'

const PAGE_SIZE = 10

export function ReelsView() {
  const router = useRouter()
  const toast = useToast()
  const [items, setItems] = useState<BackendVideoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [activeIndex, setActiveIndex] = useState(0)
  const [unmutedIndex, setUnmutedIndex] = useState<number | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)

  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const viewedIds = useRef<Set<string>>(new Set())
  // View-session ticket per reel, taken when it becomes the active one and
  // redeemed when the viewer scrolls away from it.
  const viewTickets = useRef<Map<string, string>>(new Map())
  const startViewSession = useCallback((videoId: string) => {
    if (viewTickets.current.has(videoId) || viewedIds.current.has(videoId)) return
    viewTickets.current.set(videoId, '') // reserve: one session per reel
    videoApi
      .startViewSession(videoId)
      .then((session) => viewTickets.current.set(videoId, session.ticket))
      .catch(() => viewTickets.current.delete(videoId))
  }, [])

  useEffect(() => {
    videoApi
      .getReels('7d', 1, PAGE_SIZE)
      .then((res) => {
        setItems(res.data || [])
        setHasMore(res.pagination ? res.pagination.total_pages > 1 : (res.data || []).length >= PAGE_SIZE)
      })
      .catch((err) => console.error('[ReelsView] Failed to load reels feed:', err))
      .finally(() => setLoading(false))
  }, [])

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return
    const nextPage = page + 1
    setLoadingMore(true)
    videoApi
      .getReels('7d', nextPage, PAGE_SIZE)
      .then((res) => {
        const more = res.data || []
        if (more.length > 0) {
          setItems((prev) => [...prev, ...more])
          setPage(nextPage)
        }
        setHasMore(res.pagination ? nextPage < res.pagination.total_pages : more.length >= PAGE_SIZE)
      })
      .catch((err) => console.error('[ReelsView] Failed to load more reels:', err))
      .finally(() => setLoadingMore(false))
  }, [hasMore, loadingMore, page])

  // Tracks which item is currently in view (drives autoplay/pause via
  // windowed rendering below) and records a view once per reel when it
  // scrolls out of the active slot, and triggers pagination near the end —
  // mirroring the IntersectionObserver sentinel pattern already used in
  // home-view.tsx, but observing every item instead of one bottom sentinel.
  useEffect(() => {
    if (items.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = Number(entry.target.getAttribute('data-index'))
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            if (items[index]) startViewSession(items[index].id)
            setActiveIndex((prev) => {
              const left = items[prev]
              const ticket = left && viewTickets.current.get(left.id)
              if (prev !== index && ticket && !viewedIds.current.has(left.id)) {
                viewedIds.current.add(left.id)
                viewTickets.current.delete(left.id)
                // Counted only if it stayed active for min_watch_seconds;
                // shorter looks get 425 from the server and are ignored.
                videoApi.recordView(left.id, ticket).catch(() => {})
              }
              return index
            })
            if (index >= items.length - 3) loadMore()
          }
        })
      },
      { threshold: [0, 0.6] }
    )

    itemRefs.current.forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [items, loadMore, startViewSession])

  const requireAuth = () => {
    if (getAuthToken()) return true
    router.push('/login?next=/reels')
    return false
  }

  const handleToggleLike = (video: BackendVideoResponse) => {
    if (!requireAuth()) return
    const previous = { liked: video.is_liked, count: video.likes_count }
    setItems((prev) =>
      prev.map((v) =>
        v.id === video.id ? { ...v, is_liked: !previous.liked, likes_count: previous.count + (previous.liked ? -1 : 1) } : v
      )
    )
    videoApi
      .toggleLike(video.id)
      .then((res) => {
        setItems((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, is_liked: res.liked, likes_count: res.total_likes } : v))
        )
      })
      .catch((err) => {
        console.error('[ReelsView] Toggle like error:', err)
        toast.error('Không thể thích video này. Vui lòng thử lại.')
        setItems((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, is_liked: previous.liked, likes_count: previous.count } : v))
        )
      })
  }

  const handleToggleSave = (video: BackendVideoResponse) => {
    if (!requireAuth()) return
    const previous = video.is_saved
    setItems((prev) => prev.map((v) => (v.id === video.id ? { ...v, is_saved: !previous } : v)))
    videoApi
      .toggleSave(video.id)
      .then((res) => {
        setItems((prev) => prev.map((v) => (v.id === video.id ? { ...v, is_saved: res.saved } : v)))
        toast.success(res.saved ? 'Đã lưu video' : 'Đã bỏ lưu video')
      })
      .catch((err) => {
        console.error('[ReelsView] Toggle save error:', err)
        toast.error('Không thể lưu video này. Vui lòng thử lại.')
        setItems((prev) => prev.map((v) => (v.id === video.id ? { ...v, is_saved: previous } : v)))
      })
  }

  if (loading) {
    return (
      <div className="fixed inset-0 z-40 bg-black flex items-center justify-center">
        <Loader2 size={32} className="text-white/80 animate-spin" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center text-center px-6">
        <button
          onClick={() => router.back()}
          className="absolute top-4 left-4 text-white/80 hover:text-white p-2 rounded-full bg-white/10"
          aria-label="Đóng"
        >
          <X size={20} />
        </button>
        <Film size={40} className="text-white/40 mb-3" />
        <h3 className="text-white font-bold text-base mb-1">Chưa có Reels nào</h3>
        <p className="text-xs text-white/50 max-w-xs mb-5">
          Hãy là người đầu tiên đăng một video ngắn lên PipeVid.
        </p>
        <button
          onClick={() => setUploadOpen(true)}
          className="bg-gradient-to-r from-coral to-rose-500 text-white font-bold text-sm px-5 py-2.5 rounded-xl flex items-center gap-2"
        >
          <Plus size={16} /> Đăng Reel đầu tiên
        </button>
        {uploadOpen && <ReelUploadModal onClose={() => setUploadOpen(false)} />}
      </div>
    )
  }

  return (
    <div className="reels-scroll-container fixed inset-0 z-40 bg-black overflow-y-scroll snap-y snap-mandatory">
      <button
        onClick={() => router.back()}
        className="fixed top-4 left-4 z-50 text-white/90 hover:text-white p-2 rounded-full bg-black/40 backdrop-blur-sm"
        aria-label="Đóng"
      >
        <X size={20} />
      </button>

      {items.map((video, index) => {
        // Only the exact active item gets a real, playing <Player> — an
        // earlier version also pre-mounted the immediate neighbors, but
        // Player unconditionally autoplays whatever mounts, so that meant up
        // to 3 HLS streams decoding simultaneously and janking the scroll on
        // this host. One playing video at a time trades a brief HLS init
        // spinner on swipe for an actually smooth snap-scroll.
        const isNearActive = index === activeIndex
        const isMuted = unmutedIndex !== index

        return (
          <div
            key={video.id}
            ref={(el) => { itemRefs.current[index] = el }}
            data-index={index}
            className="relative w-full h-screen snap-start flex items-center justify-center bg-black"
          >
            {isNearActive ? (
              <div
                className="reel-player-wrapper relative w-full h-full max-w-[480px] mx-auto"
                onClick={() => setUnmutedIndex(isMuted ? index : null)}
              >
                <Player
                  hlsUrl={video.hls_url}
                  poster={video.thumbnail_url}
                  muted={isMuted}
                  loop
                  hideNativeControls
                  item={video}
                />
                {isMuted ? (
                  <div className="absolute bottom-28 left-4 bg-black/50 rounded-full p-2 pointer-events-none">
                    <VolumeX size={16} className="text-white" />
                  </div>
                ) : (
                  <div className="absolute bottom-28 left-4 bg-black/50 rounded-full p-2 pointer-events-none">
                    <Volume2 size={16} className="text-white" />
                  </div>
                )}
              </div>
            ) : (
              <img
                src={video.thumbnail_url || undefined}
                alt={video.title}
                className="w-full h-full max-w-[480px] mx-auto object-cover"
              />
            )}

            {/* Overlay: caption + creator (bottom-left) */}
            <div className="absolute bottom-6 left-4 right-20 text-white pointer-events-none">
              <div className="flex items-center gap-2 mb-2 pointer-events-auto">
                <Avatar text={video.creator.name.slice(0, 2).toUpperCase()} image={video.creator.avatar} size="normal" />
                <span
                  className="font-semibold text-sm cursor-pointer"
                  onClick={() => router.push(`/channels/${video.creator.id}`)}
                >
                  {video.creator.name}
                </span>
              </div>
              <p className="text-sm line-clamp-2">{video.title}</p>
            </div>

            {/* Overlay: like/save actions (bottom-right) */}
            <div className="absolute bottom-6 right-3 flex flex-col items-center gap-5">
              <button
                onClick={(e) => { e.stopPropagation(); handleToggleLike(video) }}
                className="flex flex-col items-center gap-1 text-white"
              >
                <span className={`p-2.5 rounded-full ${video.is_liked ? 'bg-coral' : 'bg-black/40'}`}>
                  <Heart size={20} fill={video.is_liked ? 'currentColor' : 'none'} />
                </span>
                <span className="text-[11px] font-semibold">{video.likes_count > 0 ? video.likes_count : ''}</span>
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleToggleSave(video) }}
                className="flex flex-col items-center gap-1 text-white"
              >
                <span className={`p-2.5 rounded-full ${video.is_saved ? 'bg-coral' : 'bg-black/40'}`}>
                  <Bookmark size={20} fill={video.is_saved ? 'currentColor' : 'none'} />
                </span>
              </button>
            </div>
          </div>
        )
      })}

      {loadingMore && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 text-white/70">
          <Loader2 size={18} className="animate-spin" />
        </div>
      )}

      <button
        onClick={() => setUploadOpen(true)}
        className="fixed bottom-8 right-1/2 translate-x-[160px] sm:translate-x-[200px] z-50 bg-gradient-to-r from-coral to-rose-500 text-white p-3.5 rounded-full shadow-xl shadow-coral/30"
        aria-label="Đăng Reel mới"
      >
        <Plus size={20} />
      </button>

      {uploadOpen && <ReelUploadModal onClose={() => setUploadOpen(false)} />}
    </div>
  )
}
