'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Heart,
  Share2,
  Radio,
  Users,
  Clock,
  Loader2
} from 'lucide-react'
import { livestreamApi } from '@/src/lib/api/livestream'
import { videoApi } from '@/src/lib/api/video'
import { useToast } from '@/src/components/common/toast-provider'
import { followApi } from '@/src/lib/api/follow'
import { authApi } from '@/src/lib/api/auth'
import { getAuthToken } from '@/src/lib/api/client'
import { Player } from '@/src/components/common/player'
import { LiveBadge } from '@/src/components/common/live-badge'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { useLiveViewers } from '@/src/features/livestream/hooks/use-live-viewers'
import { ChatPanel } from '@/src/features/livestream/components/chat-panel'

interface LiveRoomViewProps {
  id?: string
}

// hh:mm:ss elapsed since `startedAt`, ticking every second. Returns null
// when there's no real start time to compute from (never a fake fallback).
function useUptime(startedAt?: string) {
  const [elapsed, setElapsed] = useState<string | null>(null)

  useEffect(() => {
    if (!startedAt) {
      setElapsed(null)
      return
    }
    const start = new Date(startedAt).getTime()

    const tick = () => {
      const diff = Math.max(0, Math.floor((Date.now() - start) / 1000))
      const h = Math.floor(diff / 3600)
      const m = Math.floor((diff % 3600) / 60)
      const s = diff % 60
      setElapsed(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`)
    }

    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [startedAt])

  return elapsed
}

export function LiveRoomView({ id }: LiveRoomViewProps) {
  const router = useRouter()
  const toast = useToast()
  const [streamData, setStreamData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [otherStreams, setOtherStreams] = useState<any[]>([])
  const [hearted, setHearted] = useState(false)
  const [hearting, setHearting] = useState(false)
  const [heartCount, setHeartCount] = useState(0)
  const [copied, setCopied] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)
  const [viewerId, setViewerId] = useState<string | null>(null)
  const [floatingHearts, setFloatingHearts] = useState<number[]>([])
  const heartIdRef = useRef(0)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setNotFound(false)

    livestreamApi
      .getStreamByID(id)
      .then((res) => {
        if (res) setStreamData(res)
        else setNotFound(true)
      })
      .catch((err) => {
        console.error('[LiveRoomView] Failed to fetch stream by ID:', id, err)
        setNotFound(true)
      })
      .finally(() => setLoading(false))

    // Fetch active streams for recommendations
    livestreamApi
      .getActiveStreams(1, 10)
      .then((res) => {
        if (res && res.data) {
          setOtherStreams(res.data.filter((s: any) => s.id !== id))
        }
      })
      .catch((err) => console.error('Failed to load active streams list:', err))
  }, [id])

  useEffect(() => {
    if (!id) return
    let disposed = false
    let pending = false
    const timer = setInterval(async () => {
      if (pending) return
      pending = true
      try {
        const room = await livestreamApi.getStreamByID(id)
        if (!disposed && room) setStreamData(room)
      } catch { /* Keep the last known state; never infer offline from a network error. */ }
      finally { pending = false }
    }, 20000)
    return () => { disposed = true; clearInterval(timer) }
  }, [id])

  // Seed the real "following" state for this streamer's channel — only
  // possible once we know the streamer's id from the stream detail response,
  // and only meaningful for a logged-in viewer.
  useEffect(() => {
    const streamerId = streamData?.streamer?.id
    if (!streamerId || !getAuthToken()) return

    videoApi
      .getChannelDetails(streamerId)
      .then((res) => setSubscribed(!!res?.is_following))
      .catch((err) => console.error('[LiveRoomView] Failed to load channel follow state:', err))
  }, [streamData?.streamer?.id])

  // Who is watching, so the streamer's own room doesn't offer "follow".
  useEffect(() => {
    if (!getAuthToken()) return
    authApi
      .getProfile()
      .then((profile) => setViewerId(profile?.id ?? null))
      .catch(() => {})
  }, [])

  const liveViewers = useLiveViewers(streamData?.id, streamData?.is_live, streamData?.started_at)
  const streamItem = streamData
  const viewersCount = liveViewers ?? streamData?.viewers_count ?? 0

  const uptime = useUptime(streamItem?.started_at)

  const creatorName = streamItem?.streamer?.name || 'Streamer'
  const creatorAvatar = creatorName.slice(0, 2).toUpperCase()
  const isOwnStream = Boolean(viewerId && streamItem?.streamer?.id === viewerId)

  // A heart flying up from the player, kept for ~1.5s then removed.
  const spawnFloatingHeart = useCallback(() => {
    const heartId = ++heartIdRef.current
    setFloatingHearts((prev) => [...prev, heartId])
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h !== heartId))
    }, 1500)
  }, [])

  // Fired for every heart broadcast in the room's SSE channel — from other
  // viewers as well as the echo of this viewer's own click — so the count
  // and animation stay in sync for everyone, not just whoever clicked.
  const handleHeartBroadcast = useCallback((totalHearts: number) => {
    setHeartCount(totalHearts)
    setHearted(true)
    spawnFloatingHeart()
  }, [spawnFloatingHeart])

  const handleHeart = () => {
    if (!streamItem?.id || !streamItem.is_live) return
    setHearting(true)
    setTimeout(() => setHearting(false), 500)

    // Update immediately from this request's own response — don't rely
    // solely on the room SSE broadcast (handleHeartBroadcast) for the
    // sender's own feedback, in case that connection is slow/down.
    livestreamApi
      .heartStream(streamItem.id)
      .then((res) => {
        setHeartCount(res.total_hearts)
        setHearted(true)
        spawnFloatingHeart()
      })
      .catch(() => toast.error('Không gửi được lượt tim. Vui lòng thử lại.'))
  }

  const handleFollowToggle = () => {
    const streamerId = streamItem?.streamer?.id
    if (!streamerId || followBusy) return

    if (!getAuthToken()) {
      router.push(`/login?next=/live/${id}`)
      return
    }

    const previous = subscribed
    setSubscribed(!previous)
    setFollowBusy(true)

    followApi
      .toggleFollow(streamerId)
      .then((res) => setSubscribed(res.following))
      .catch((err) => {
        console.error('[LiveRoomView] Failed to toggle follow:', err)
        setSubscribed(previous)
        toast.error('Không thể theo dõi kênh này. Vui lòng thử lại.')
      })
      .finally(() => setFollowBusy(false))
  }

  const handleShare = async () => {
    setCopied(false)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Không thể sao chép liên kết. Bạn có thể sao chép trên thanh địa chỉ.')
    }
  }

  if (loading) {
    return (
      <div className="content-view watch-view flix-cinema-view live-room-view">
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-gray-400">
          <Loader2 size={28} className="animate-spin text-coral" />
          <span className="text-sm">Đang tải phòng live...</span>
        </div>
      </div>
    )
  }

  if (notFound || !streamItem) {
    return (
      <div className="content-view watch-view flix-cinema-view live-room-view">
        <button
          className="back-link flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6"
          onClick={() => router.push('/')}
        >
          <ChevronLeft size={16} /> Về trang Khám phá
        </button>
        <div className="flex flex-col items-center justify-center gap-2 py-24 text-gray-400">
          <span className="text-sm">Không tìm thấy phòng live này, hoặc buổi live đã kết thúc.</span>
        </div>
      </div>
    )
  }

  return (
    <div className="content-view watch-view flix-cinema-view live-room-view">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between mb-4">
        <button
          className="back-link flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          onClick={() => router.push('/')}
        >
          <ChevronLeft size={16} /> Về trang Khám phá
        </button>

        <div className="flex items-center gap-2">
          <span className="live-status-pill bg-rose-500/15 text-rose-400 border border-rose-500/30 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 animate-pulse">
            <Radio size={13} className="text-rose-500" /> {streamItem.is_live ? 'ĐANG PHÁT TRỰC TIẾP' : 'BUỔI PHÁT ĐÃ DỪNG'}
          </span>
        </div>
      </div>

      {/* Main Grid: Cinema Player + Docked Live Chat */}
      <div className="watch-grid">
        <div className="watch-main-col">
          {/* Cinema Live Player Wrapper */}
          <div className="cinema-player-wrapper live-player-glow relative">
            <Player
              item={{
                ...streamItem,
                live: Boolean(streamItem.is_live),
              }}
              hlsUrl={streamItem.hls_url || streamItem.hlsUrl}
            />
            {/* Floating hearts — one per real heart broadcast in the room,
                from any viewer, not just this tab's own clicks. */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {floatingHearts.map((heartId, i) => (
                <Heart
                  key={heartId}
                  size={28}
                  fill="currentColor"
                  className="floating-heart text-rose-500 absolute bottom-4"
                  style={{ right: `${12 + (i % 5) * 14}%` }}
                />
              ))}
            </div>
          </div>

          {/* Title & Live Metadata Card */}
          <div className="cinema-meta-card">
            <div className="watch-title-block">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <LiveBadge />
                <span className="category-pill">{streamItem.category || 'Trực tiếp'}</span>
                {uptime && (
                  <span className="status-pill text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                    <Clock size={14} /> Thời gian live: {uptime}
                  </span>
                )}
              </div>

              <h1 className="cinema-title">{streamItem.title}</h1>

              <div className="cinema-stats flex items-center gap-4 text-sm text-gray-400 mt-1">
                <span className="flex items-center gap-1.5 text-coral font-bold">
                  <Users size={16} /> {viewersCount.toLocaleString()} đang xem
                </span>
                <span>· Bắt đầu {streamItem.started_at ? new Date(streamItem.started_at).toLocaleTimeString() : 'Gần đây'}</span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="cinema-action-bar">
              <button
                className={`action-pill ${hearted ? 'active-like' : ''} ${hearting ? 'scale-110' : ''}`}
                onClick={handleHeart}
                disabled={!streamItem.is_live}
              >
                <Heart size={16} fill={hearted ? 'currentColor' : 'none'} className={hearted ? 'text-rose-500' : ''} />
                <span>{heartCount.toLocaleString()} Lượt tim</span>
              </button>

              <button className="action-pill" onClick={handleShare}>
                <Share2 size={16} />
                <span>{copied ? 'Đã sao chép link!' : 'Chia sẻ'}</span>
              </button>
            </div>
          </div>

          {/* Creator Profile Banner */}
          <div className="cinema-creator-card">
            <div className="flex items-center gap-3">
              <Avatar text={creatorAvatar} src={streamItem?.streamer?.avatar || undefined} size="large" />
              <div className="creator-details">
                <div className="flex items-center gap-1.5">
                  <strong className="text-white text-base">{creatorName}</strong>
                </div>
              </div>
            </div>
            {!isOwnStream && (
              <button
                className={`follow-button flix-subscribe-btn ${subscribed ? 'bg-zinc-800 text-gray-300 hover:bg-zinc-700' : ''}`}
                onClick={handleFollowToggle}
                disabled={followBusy}
              >
                {subscribed ? 'Đang theo dõi' : 'Theo dõi kênh'}
              </button>
            )}
          </div>

          {/* Up Next & Live Recommendations */}
          <section className="more-streams-section mt-8">
            <SectionTitle
              title="Các kênh đang live khác"
            />
            {otherStreams.length === 0 ? (
              <div className="mt-4 p-6 rounded-xl bg-zinc-900/40 border border-white/10 text-center flex flex-col items-center gap-2">
                <Radio size={22} className="text-zinc-500" />
                <p className="text-xs text-zinc-400">Hiện không có kênh nào khác đang live.</p>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {otherStreams.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-zinc-900/60 border border-white/10 hover:border-coral/40 transition-all cursor-pointer flex gap-3"
                  onClick={() => router.push(`/live/${s.id}`)}
                >
                  <div className="w-24 h-16 rounded-lg overflow-hidden bg-zinc-800 relative shrink-0">
                    <img src={s.thumbnail_url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80'} alt={s.title} className="w-full h-full object-cover" />
                    <div className="absolute top-1 left-1">
                      <LiveBadge />
                    </div>
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[11.5px] px-1.5 py-0.5 rounded font-mono">
                      {s.viewers_count || 0}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-white text-sm font-semibold truncate hover:text-coral transition-colors">
                      {s.title}
                    </h4>
                    <p className="text-gray-400 text-xs mt-0.5">{s.streamer?.name || 'Streamer'}</p>
                    <span className="text-coral text-xs font-medium mt-1">{s.category}</span>
                  </div>
                </div>
              ))}
            </div>
            )}
          </section>
        </div>

        {/* Sidebar: Fixed Live Chat Panel */}
        <aside className="watch-sidebar">
          <div className="watch-chat-col h-full">
            <ChatPanel
              key={`${streamItem.id}:${streamItem.started_at || ''}`}
              isLive={Boolean(streamItem.is_live)}
              streamId={streamItem.id}
              viewersCount={viewersCount}
              onHeartBroadcast={handleHeartBroadcast}
              onHeartTotal={setHeartCount}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
