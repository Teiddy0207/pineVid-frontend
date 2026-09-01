'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Bookmark,
  Eye,
  CheckCircle2,
  Sparkles,
  ListVideo,
  ThumbsUp,
  Share2,
  ShieldCheck,
  Zap,
  Play
} from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { followApi } from '@/src/lib/api/follow'
import { apiFetch, getAuthToken } from '@/src/lib/api/client'
import { Player } from '@/src/components/common/player'
import { Avatar } from '@/src/components/common/avatar'
import { CommentsSection } from './comments-section'

import { InteractiveSubtitles } from '@/src/components/video/interactive-subtitles'

interface WatchViewProps {
  id?: string
}

export function WatchView({ id }: WatchViewProps) {
  const router = useRouter()
  const [videoData, setVideoData] = useState<any>(null)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(1)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)
  const [currentTimeSec, setCurrentTimeSec] = useState(0)

  useEffect(() => {
    // Fetch logged-in user profile to check ownership
    apiFetch<any>('/user/profile')
      .then((res) => setCurrentUser(res))
      .catch(() => {})

    if (id) {
      videoApi
        .getVideoByID(id)
        .then((res) => {
          if (res) {
            setVideoData(res)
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
  }, [id])

  // Record view count after watching for >10 seconds
  useEffect(() => {
    if (!id) return

    const timer = setTimeout(() => {
      videoApi
        .recordView(id)
        .then((res) => {
          if (res && typeof res.total_views === 'number') {
            setVideoData((prev: any) => (prev ? { ...prev, views: res.total_views } : prev))
          }
        })
        .catch((err) => console.error('Failed to record view count:', err))
    }, 10000)

    return () => clearTimeout(timer)
  }, [id])

  const item = videoData || {
    id,
    title: `Video #${id?.slice(0, 8) || ''}`,
    category: 'Education',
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

  useEffect(() => {
    if (!creatorId) return
    videoApi
      .getChannelDetails(creatorId)
      .then((res) => setIsFollowing(!!res?.is_following))
      .catch(() => {})
  }, [creatorId])

  const handleFollowToggle = () => {
    if (!creatorId || followBusy) return
    setFollowBusy(true)
    followApi
      .toggleFollow(creatorId)
      .then((res) => setIsFollowing(res.following))
      .catch((err) => console.error('Failed to toggle follow:', err))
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
        }
      })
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
          <ChevronLeft size={16} /> Back to Studio Library
        </button>

        <div className="flex items-center gap-2">
          <span className="flix-tag bg-coral/15 text-coral border border-coral/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Sparkles size={13} /> Full HD 1080p
          </span>
          <span className="flix-tag bg-purple-500/15 text-purple-300 border border-purple-500/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Zap size={13} /> VOD Cinema
          </span>
        </div>
      </div>

      {/* Main Grid: Cinema Player + Up Next Sidebar */}
      <div className="watch-grid">
        <div className="watch-main-col">
          {/* Cinema Ambient Player Container */}
          <div className="cinema-player-wrapper overflow-hidden rounded-3xl border border-white/10 shadow-2xl relative">
            <Player
              item={{
                ...item,
                live: false,
                is_live: false,
              }}
              hlsUrl={item.hls_url || item.hlsUrl}
              isLive={false}
              onTimeUpdate={setCurrentTimeSec}
            />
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
              <div className="flex items-center gap-2 mb-2">
                <span className="category-pill">{item.category || 'Film'}</span>
                <span className="status-pill text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                  <ShieldCheck size={14} /> High Quality VOD
                </span>
              </div>
              <h1 className="cinema-title">{item.title}</h1>
              <p className="cinema-stats">
                <Eye size={14} className="inline mr-1 text-gray-400" />
                {(item.views || 0).toLocaleString()} views · Published {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recently'}
              </p>
            </div>

            {/* Action Bar */}
            <div className="cinema-action-bar">
              <button
                className={`action-pill ${liked ? 'active-like' : ''}`}
                onClick={handleLikeToggle}
              >
                <ThumbsUp size={16} fill={liked ? 'currentColor' : 'none'} />
                <span>{likeCount} Likes</span>
              </button>

              <button
                className={`action-pill ${saved ? 'active-save' : ''}`}
                onClick={() => setSaved(!saved)}
              >
                <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>

              <button className="action-pill" onClick={handleShare}>
                <Share2 size={16} />
                <span>{copied ? 'Link Copied!' : 'Share'}</span>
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
                  <CheckCircle2 size={15} className="text-cyan-400 fill-cyan-400/20" />
                </div>
                <small className="text-gray-400 text-xs">
                  {isOwner ? 'Your Official Channel' : 'Verified Creator · Click to view Channel'}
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
                Studio Manager (Your Video)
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
                {isFollowing ? 'Following' : 'Subscribe Channel'}
              </button>
            )}
          </div>

          {/* Video Description Box */}
          <div className="cinema-description-box">
            <h3>Description</h3>
            <p>{item.description || 'A short video uploaded to PipeVid Creator Studio.'}</p>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="desc-tag">#PipeVid</span>
              <span className="desc-tag">#Cinema</span>
              <span className="desc-tag">#VOD</span>
              <span className="desc-tag">#HD</span>
            </div>
          </div>

          {/* Realtime Comments Section Component */}
          {id && <CommentsSection videoId={id} />}
        </div>

        {/* Smart Sidebar: Up Next Queue List */}
        <aside className="watch-sidebar">
          <div className="sidebar-tab-switcher">
            <button className="active">
              <ListVideo size={15} /> Up Next Queue
            </button>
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
                    <span className="duration-tag">{v.duration || '00:00'}</span>
                    <div className="thumb-hover-overlay">
                      <Play size={18} className="text-white fill-white" />
                    </div>
                  </div>
                  <div className="upnext-info">
                    <strong>{v.title}</strong>
                    <small>{v.category || 'Film'} · {v.views || 0} views</small>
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
