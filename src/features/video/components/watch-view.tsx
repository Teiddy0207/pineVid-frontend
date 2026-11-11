'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Bookmark,
  Eye,
  ListVideo,
  ThumbsUp,
  Share2,
  ShieldCheck,
  Play
} from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { followApi } from '@/src/lib/api/follow'
import { apiFetch, getAuthToken } from '@/src/lib/api/client'
import { subscribeViewCount } from '@/src/lib/api/view-socket'
import { Player } from '@/src/components/common/player'
import { Avatar } from '@/src/components/common/avatar'
import { ReplayChat } from './replay-chat'
import { CommentsSection } from './comments-section'
import { useToast } from '@/src/components/common/toast-provider'
import { formatViews, formatRelativeTime } from '@/src/lib/utils/format'

import { InteractiveSubtitles } from '@/src/components/video/interactive-subtitles'

interface WatchViewProps {
  id?: string
}

export function WatchView({ id }: WatchViewProps) {
  const router = useRouter()
  const toast = useToast()
  const [progressWritable, setProgressWritable] = useState(false)
  const [resumePosition, setResumePosition] = useState<number | null>(null)
  const [videoData, setVideoData] = useState<any>(null)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [saved, setSaved] = useState(false)
  const [saveBusy, setSaveBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)
  const [currentTimeSec, setCurrentTimeSec] = useState(0)
  const [descExpanded, setDescExpanded] = useState(false)
  const [theaterMode, setTheaterMode] = useState(false)
  const [autoplayNext, setAutoplayNext] = useState(true)

  useEffect(() => {
    // Fetch logged-in user profile to check ownership
    apiFetch<any>('/user/profile')
      .then((res) => setCurrentUser(res))
      .catch(() => {})

    setCurrentTimeSec(0)
    setVideoData(null)
    setResumePosition(null)
    setProgressWritable(false)
    let disposed = false
    if (id) {
      const progress = getAuthToken() ? videoApi.getProgress(id) : Promise.resolve(null)
      progress.then((p) => {
        if (!disposed) {
          setResumePosition(p && !p.completed ? p.position_seconds : 0)
          setProgressWritable(p !== null)
        }
      })
        .catch(() => { if (!disposed) setResumePosition(0) })
    }
    if (id) {
      videoApi
        .getVideoByID(id)
        .then((res) => {
          if (res && !disposed) {
            setVideoData(res)
            setLiked(!!res.is_liked)
            setLikeCount(res.likes_count || 0)
            setSaved(!!res.is_saved)
          }
        })
        .catch((err) => {
          console.error('[WatchView] Video fetch failed for ID:', id, err)
        })
    }

    // Fetch related videos for sidebar queue
    videoApi
      .getPublicVideos(1, 8)
      .then((res) => {
        if (res && res.data) {
          setRecommendations(res.data.filter((v: any) => v.id !== id))
        }
      })
      .catch((err) => console.error('Failed to load recommended videos:', err))
    return () => { disposed = true }
  }, [id])

  // Count a view once the viewer has watched min_watch_seconds (a view
  // session ticket, re-checked on the server clock), and keep the counter
  // live over WebSocket while the page is open.
  useEffect(() => {
    if (!id) return

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    // Totals only grow; never let a late frame move the counter back.
    const showViews = (views: number) =>
      setVideoData((prev: any) => (prev && views >= (prev.views ?? 0) ? { ...prev, views } : prev))

    videoApi
      .startViewSession(id)
      .then((session) => {
        if (cancelled) return
        const record = (retriesLeft: number) => {
          videoApi
            .recordView(id, session.ticket)
            .then((res) => {
              if (!cancelled && typeof res.total_views === 'number') showViews(res.total_views)
            })
            .catch((err) => {
              // 425 Too Early: our timer ran a little ahead of the server's.
              if (!cancelled && retriesLeft > 0 && String(err?.message).includes('minimum watch time')) {
                timer = setTimeout(() => record(retriesLeft - 1), 2000)
              } else {
                console.error('Failed to record view count:', err)
              }
            })
        }
        timer = setTimeout(() => record(1), (session.min_watch_seconds || 10) * 1000)
      })
      .catch((err) => console.error('Failed to start view session:', err))

    const unsubscribe = subscribeViewCount(id, (update) => showViews(update.total_views))

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      unsubscribe()
    }
  }, [id])

  const item = videoData || {
    id,
    title: `Video #${id?.slice(0, 8) || ''}`,
    category: 'Giáo dục',
    views: 0,
    live: false,
  }

  const creatorName =
    typeof item.creator === 'object' && item.creator?.name
      ? item.creator.name
      : typeof item.creator === 'string'
      ? item.creator
      : item.user_name || 'Creator'

  const creatorAvatar =
    typeof item.creator === 'object' && item.creator?.avatar
      ? item.creator.avatar
      : item.user_avatar || ''

  const creatorId =
    typeof item.creator === 'object' && item.creator?.id
      ? item.creator.id
      : item.user_id

  const isOwner =
    currentUser &&
    (currentUser.id === creatorId ||
      currentUser.username === creatorName ||
      currentUser.email === creatorName)

  const creatorDisplayName = String(creatorName || 'Creator')
  const [subscribersCount, setSubscribersCount] = useState<number | null>(null)

  useEffect(() => {
    if (!creatorId) return
    videoApi
      .getChannelDetails(creatorId)
      .then((res) => {
        setIsFollowing(!!res?.is_following)
        setSubscribersCount(typeof res?.subscribers_count === 'number' ? res.subscribers_count : null)
      })
      .catch(() => {})
  }, [creatorId])

  const handleFollowToggle = () => {
    if (!creatorId || followBusy) return
    if (!getAuthToken()) {
      router.push(`/login?next=/watch/${id}`)
      return
    }
    setFollowBusy(true)
    followApi
      .toggleFollow(creatorId)
      .then((res) => setIsFollowing(res.following))
      .catch((err) => {
        console.error('Failed to toggle follow:', err)
        toast.error('Không thể theo dõi kênh này. Vui lòng thử lại.')
      })
      .finally(() => setFollowBusy(false))
  }

  const handleLikeToggle = () => {
    if (!id) return
    if (!getAuthToken()) {
      router.push(`/login?next=/watch/${id}`)
      return
    }
    videoApi
      .toggleLike(id)
      .then((res) => {
        if (res) {
          setLiked(res.liked)
          setLikeCount(res.total_likes)
        }
      })
      .catch((err) => {
        console.error('Failed to toggle like:', err)
        if (err.message && err.message.includes('401')) {
          router.push(`/login?next=/watch/${id}`)
        } else {
          toast.error('Không thể thích video này. Vui lòng thử lại.')
        }
      })
  }

  const handleSaveToggle = () => {
    if (!id || saveBusy) return
    if (!getAuthToken()) {
      router.push(`/login?next=/watch/${id}`)
      return
    }
    setSaveBusy(true)
    videoApi
      .toggleSave(id)
      .then((res) => {
        if (res) {
          setSaved(res.saved)
          toast.success(res.saved ? 'Đã lưu video' : 'Đã bỏ lưu video')
        }
      })
      .catch((err) => {
        console.error('Failed to toggle save:', err)
        if (err.message && err.message.includes('401')) {
          router.push(`/login?next=/watch/${id}`)
        } else {
          toast.error('Không thể lưu video này. Vui lòng thử lại.')
        }
      })
      .finally(() => setSaveBusy(false))
  }

  const handlePlaybackEnded = () => {
    if (!autoplayNext || recommendations.length === 0) return
    router.push(`/watch/${recommendations[0].id}`)
  }

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="content-view watch-view flix-cinema-view">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between mb-4">
        <button
          className="back-link flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          onClick={() => router.push('/videos')}
        >
          <ChevronLeft size={16} /> Quay lại Thư viện Studio
        </button>

        <div className="flex items-center gap-2">
          <span className="flix-tag bg-coral/15 text-coral border border-coral/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            {item.category || 'Video'}
          </span>
        </div>
      </div>

      {/* Main Grid: Cinema Player + Up Next Sidebar */}
      <div className={`watch-grid ${theaterMode ? 'theater-mode' : ''}`}>
        <div className="watch-main-col">
          {/* Cinema Ambient Player Container */}
          <div className="cinema-player-wrapper relative">
            {videoData && videoData.id === id && resumePosition !== null && <Player
              key={id}
              progressVideoId={progressWritable ? id : undefined}
              initialPosition={resumePosition}
              item={{
                ...item,
                live: false,
                is_live: false,
              }}
              hlsUrl={item.hls_url || item.hlsUrl}
              isLive={false}
              ambient
              theaterMode={theaterMode}
              onToggleTheater={() => setTheaterMode((v) => !v)}
              onTimeUpdate={setCurrentTimeSec}
              onEnded={handlePlaybackEnded}
            />}
            {/* Multilingual Subtitles Overlay */}
            <InteractiveSubtitles
              category={item.category || 'Education'}
              videoTitle={item.title}
              videoId={item.id}
              currentTimeSec={currentTimeSec}
            />
          </div>

          {/* Title & Metadata Card */}
          <div className="cinema-meta-card">
            <div className="watch-title-block">
              <div className="watch-title-tags flex items-center gap-2 mb-2">
                <span className="category-pill">{item.category || 'Film'}</span>
                {/* <span className="status-pill text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                  <ShieldCheck size={14} /> VOD Chất lượng cao
                </span> */}
              </div>
              <h1 className="cinema-title">{item.title}</h1>
              <p className="cinema-stats">
                <Eye size={14} className="inline mr-1 text-gray-400" />
                {formatViews(item.views)} lượt xem · đăng {formatRelativeTime(item.created_at)}
              </p>
            </div>

            {/* Action Bar */}
            <div className="cinema-action-bar">
              <button
                className={`action-pill ${liked ? 'active-like' : ''}`}
                onClick={handleLikeToggle}
              >
                <ThumbsUp size={16} fill={liked ? 'currentColor' : 'none'} />
                <span>{likeCount} Thích</span>
              </button>

              <button
                className={`action-pill ${saved ? 'active-save' : ''}`}
                onClick={handleSaveToggle}
                disabled={saveBusy}
              >
                <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                <span>{saved ? 'Đã lưu' : 'Lưu'}</span>
              </button>

              <button className="action-pill" onClick={handleShare}>
                <Share2 size={16} />
                <span>{copied ? 'Đã sao chép liên kết!' : 'Chia sẻ'}</span>
              </button>
            </div>
          </div>

          {/* Creator Profile Banner */}
          <div className="cinema-creator-card">
            <div
              className="flex items-center gap-3 cursor-pointer group flex-1"
              onClick={() => {
                const targetChannel = creatorId || encodeURIComponent(creatorDisplayName)
                router.push(`/channels/${targetChannel}`)
              }}
            >
              {creatorAvatar ? (
                <img
                  src={creatorAvatar}
                  alt={creatorDisplayName}
                  className="w-12 h-12 rounded-full object-cover border border-coral/40 shadow-md group-hover:border-coral transition-all"
                />
              ) : (
                <div className="group-hover:scale-105 transition-transform">
                  <Avatar text={creatorDisplayName.slice(0, 2).toUpperCase()} size="large" />
                </div>
              )}
              <div className="creator-details">
                <div className="flex items-center gap-1.5">
                  <strong className="text-white text-base group-hover:text-coral transition-colors">
                    {creatorDisplayName}
                  </strong>
                </div>
                <small className="text-gray-400 text-xs">
                  {isOwner
                    ? 'Kênh chính thức của bạn'
                    : subscribersCount !== null
                    ? `${formatViews(subscribersCount)} người đăng ký`
                    : 'Nhấn để xem kênh'}
                </small>
              </div>
            </div>

            {isOwner ? (
              <button
                className="follow-button bg-zinc-800 hover:bg-zinc-700 text-gray-200 border border-white/20 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                onClick={(e) => {
                  e.stopPropagation()
                  router.push('/dashboard')
                }}
              >
                Quản lý Studio
              </button>
            ) : (
              <button
                className={`follow-button flix-subscribe-btn${isFollowing ? ' is-following' : ''}`}
                disabled={followBusy}
                onClick={(e) => {
                  e.stopPropagation()
                  handleFollowToggle()
                }}
              >
                {isFollowing ? 'Đang theo dõi' : 'Đăng ký kênh'}
              </button>
            )}
          </div>

          {/* Video Description Box */}
          <div className="cinema-description-box">
            <h3>Mô tả</h3>
            <p className={descExpanded ? '' : 'line-clamp-3'}>
              {item.description || 'Chưa có mô tả.'}
            </p>
            {(item.description || '').length > 180 && (
              <button
                type="button"
                className="text-xs font-semibold text-coral hover:text-coral/80 mt-1.5"
                onClick={() => setDescExpanded((v) => !v)}
              >
                {descExpanded ? 'Thu gọn' : 'Xem thêm'}
              </button>
            )}
            {item.category && (
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <span className="desc-tag">#{item.category}</span>
              </div>
            )}
          </div>

          {/* Realtime Comments Section Component */}
          {id && <CommentsSection videoId={id} />}
        </div>

        {/* Smart Sidebar: Up Next Queue List */}
        <aside className="watch-sidebar">
          {id && videoData?.replay_session_id && videoData?.replay_started_at && (
            <ReplayChat key={id} videoId={id} startedAt={videoData.replay_started_at} currentTimeSec={currentTimeSec} />
          )}

          <div className="sidebar-tab-switcher">
            <button className="active">
              <ListVideo size={15} /> Danh sách phát tiếp theo
            </button>
            <label className="autoplay-toggle">
              <input
                type="checkbox"
                checked={autoplayNext}
                onChange={(e) => setAutoplayNext(e.target.checked)}
              />
              Tự động phát
            </label>
          </div>

          <div className="upnext-video-list">
            {recommendations.length > 0 ? (
              recommendations.map((v: BackendVideoResponse) => (
                <div
                  className="upnext-card"
                  key={v.id}
                  onClick={() => router.push(`/watch/${v.id}`)}
                >
                  <div className="upnext-thumb">
                    <img src={v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'} alt={v.title} />
                    {v.duration && <span className="duration-tag">{v.duration}</span>}
                    <div className="thumb-hover-overlay">
                      <Play size={18} className="text-white fill-white" />
                    </div>
                  </div>
                  <div className="upnext-info">
                    <strong>{v.title}</strong>
                    <small>{v.category || 'Film'} · {formatViews(v.views)} lượt xem</small>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 text-xs text-zinc-400 text-center">Chưa có video liên quan nào</div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
