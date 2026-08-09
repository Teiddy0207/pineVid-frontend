'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Heart,
  Share2,
  Bookmark,
  MessageSquare,
  Info,
  Eye,
  CheckCircle2,
  Sparkles,
  Tv,
  ListVideo,
  ThumbsUp,
  Share,
  Download,
  ShieldCheck,
  Zap,
  Play
} from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { liveStreams, videos, images } from '@/src/lib/mock-data'
import { Player } from '@/src/components/common/player'
import { LiveBadge } from '@/src/components/common/live-badge'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { ChatPanel } from '@/src/features/livestream/components/chat-panel'

interface WatchViewProps {
  id?: string
}

export function WatchView({ id }: WatchViewProps) {
  const router = useRouter()
  const [videoData, setVideoData] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(142)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<'upnext' | 'chat'>('upnext')

  useEffect(() => {
    if (id) {
      videoApi
        .getVideoByID(id)
        .then((res) => {
          if (res) {
            setVideoData(res)
          }
        })
        .catch((err) => {
          console.error('Failed to fetch video by ID:', err)
          const fallback = [...liveStreams, ...videos].find((v) => v.id === id) || liveStreams[0]
          setVideoData(fallback)
        })
    }

    // Fetch related videos for sidebar
    videoApi
      .getPublicVideos(1, 8)
      .then((res) => {
        if (res && res.data) {
          setRecommendations(res.data.filter((v: any) => v.id !== id))
        }
      })
      .catch(() => setRecommendations(videos))
  }, [id])

  const item = videoData || [...liveStreams, ...videos].find((v) => v.id === id) || liveStreams[0]

  const handleLikeToggle = () => {
    setLiked(!liked)
    setLikeCount((prev) => (liked ? prev - 1 : prev + 1))
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="content-view watch-view flix-cinema-view">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between mb-4">
        <button className="back-link flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors" onClick={() => router.push('/videos')}>
          <ChevronLeft size={16} /> Back to Video Library
        </button>

        <div className="flex items-center gap-2">
          <span className="flix-tag bg-coral/15 text-coral border border-coral/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Sparkles size={13} /> Full HD 1080p
          </span>
          <span className="flix-tag bg-purple-500/15 text-purple-300 border border-purple-500/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Zap size={13} /> Official Stream
          </span>
        </div>
      </div>

      {/* Main Grid: Cinema Player + Smart Sidebar */}
      <div className="watch-grid">
        <div className="watch-main-col">
          {/* Cinema Ambient Player Container */}
          <div className="cinema-player-wrapper">
            <Player item={item} hlsUrl={item.hls_url || item.hlsUrl} />
          </div>

          {/* Title & Metadata Card */}
          <div className="cinema-meta-card">
            <div className="watch-title-block">
              <div className="flex items-center gap-2 mb-2">
                <span className="category-pill">{item.category || 'Cinema'}</span>
                <span className="status-pill text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                  <ShieldCheck size={14} /> High Quality
                </span>
              </div>
              <h1 className="cinema-title">{item.title}</h1>
              <p className="cinema-stats">
                <Eye size={14} className="inline mr-1 text-gray-400" />
                {item.views || 0} views · Published {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recently'}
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
            <div className="flex items-center gap-3">
              <Avatar text={item.creator || 'Creator'} size="large" />
              <div className="creator-details">
                <div className="flex items-center gap-1.5">
                  <strong className="text-white text-base">{item.creator || 'Streamer Pro'}</strong>
                  <CheckCircle2 size={15} className="text-cyan-400 fill-cyan-400/20" />
                </div>
                <small className="text-gray-400 text-xs">128K Subscribers · Verified Channel</small>
              </div>
            </div>
            <button className="follow-button flix-subscribe-btn">
              Subscribe Channel
            </button>
          </div>

          {/* Video Description Box */}
          <div className="cinema-description-box">
            <h3>Description</h3>
            <p>{item.description || 'A short film about the details that make a story feel alive.'}</p>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="desc-tag">#PipeVid</span>
              <span className="desc-tag">#Cinema</span>
              <span className="desc-tag">#Trending</span>
              <span className="desc-tag">#WatchNow</span>
            </div>
          </div>
        </div>

        {/* Smart Sidebar: Up Next Queue or Live Chat */}
        <aside className="watch-sidebar">
          <div className="sidebar-tab-switcher">
            <button
              className={sidebarTab === 'upnext' ? 'active' : ''}
              onClick={() => setSidebarTab('upnext')}
            >
              <ListVideo size={15} /> Up Next Queue
            </button>
            <button
              className={sidebarTab === 'chat' ? 'active' : ''}
              onClick={() => setSidebarTab('chat')}
            >
              <MessageSquare size={15} /> Live Chat
            </button>
          </div>

          {sidebarTab === 'upnext' ? (
            <div className="upnext-video-list">
              {recommendations.length === 0
                ? videos.map((v) => (
                    <div
                      className="upnext-card"
                      key={v.id}
                      onClick={() => router.push(`/watch/${v.id}`)}
                    >
                      <div className="upnext-thumb">
                        <img src={v.image} alt={v.title} />
                        <span className="duration-tag">{v.duration}</span>
                        <div className="thumb-hover-overlay">
                          <Play size={18} className="text-white fill-white" />
                        </div>
                      </div>
                      <div className="upnext-info">
                        <strong>{v.title}</strong>
                        <small>{v.category} · {v.views} views</small>
                      </div>
                    </div>
                  ))
                : recommendations.map((v: BackendVideoResponse) => (
                    <div
                      className="upnext-card"
                      key={v.id}
                      onClick={() => router.push(`/watch/${v.id}`)}
                    >
                      <div className="upnext-thumb">
                        <img src={v.thumbnail_url || images.space} alt={v.title} />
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
                  ))}
            </div>
          ) : (
            <div className="watch-chat-col">
              <ChatPanel />
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

