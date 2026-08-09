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
import { videos, images } from '@/src/lib/mock-data'
import { Player } from '@/src/components/common/player'
import { Avatar } from '@/src/components/common/avatar'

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
          console.info('[WatchView] Unseeded video fallback for ID:', id)
          const fallback = videos.find((v) => v.id === id) || {
            id,
            title: `Uploaded Video ${id ? '#' + id.slice(0, 8) : ''}`,
            category: 'Film',
            views: 0,
            description: 'VOD Video uploaded to PipeVid library.',
            live: false,
          }
          setVideoData(fallback)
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
      .catch(() => setRecommendations(videos))
  }, [id])

  const item = videoData || videos.find((v) => v.id === id) || {
    id,
    title: 'Uploaded Video',
    category: 'Film',
    views: 0,
    live: false,
  }

  const handleLikeToggle = () => {
    setLiked(!liked)
    setLikeCount((prev) => (liked ? prev - 1 : prev + 1))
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
          <div className="cinema-player-wrapper">
            <Player
              item={{
                ...item,
                live: false,
                is_live: false,
              }}
              hlsUrl={item.hls_url || item.hlsUrl}
              isLive={false}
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
            <div className="flex items-center gap-3">
              <Avatar text={item.creator ? item.creator.slice(0, 2).toUpperCase() : 'SP'} size="large" />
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
            <p>{item.description || 'A short video uploaded to PipeVid Creator Studio.'}</p>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="desc-tag">#PipeVid</span>
              <span className="desc-tag">#Cinema</span>
              <span className="desc-tag">#VOD</span>
              <span className="desc-tag">#HD</span>
            </div>
          </div>
        </div>

        {/* Smart Sidebar: Up Next Queue List */}
        <aside className="watch-sidebar">
          <div className="sidebar-tab-switcher">
            <button className="active">
              <ListVideo size={15} /> Up Next Queue
            </button>
          </div>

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
        </aside>
      </div>
    </div>
  )
}
