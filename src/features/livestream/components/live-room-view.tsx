'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Heart,
  Share2,
  Bookmark,
  CheckCircle2,
  Sparkles,
  Radio,
  Users,
  Clock
} from 'lucide-react'
import { livestreamApi } from '@/src/lib/api/livestream'
import { Player } from '@/src/components/common/player'
import { LiveBadge } from '@/src/components/common/live-badge'
import { Avatar } from '@/src/components/common/avatar'
import { SectionTitle } from '@/src/components/common/section-title'
import { ChatPanel } from '@/src/features/livestream/components/chat-panel'

interface LiveRoomViewProps {
  id?: string
}

export function LiveRoomView({ id }: LiveRoomViewProps) {
  const router = useRouter()
  const [streamData, setStreamData] = useState<any>(null)
  const [otherStreams, setOtherStreams] = useState<any[]>([])
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    if (id) {
      livestreamApi
        .getStreamByID(id)
        .then((res) => {
          if (res) {
            setStreamData(res)
            if (res.viewers_count) {
              setLikeCount(Math.floor(res.viewers_count / 10))
            }
          }
        })
        .catch((err) => {
          console.error('[LiveRoomView] Failed to fetch stream by ID:', id, err)
        })
    }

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

  const streamItem = streamData || {
    id: id || '1',
    title: 'Phòng Phát Trực Tiếp',
    category: 'Live Stream',
    is_live: true,
    viewers_count: 0,
    hls_url: 'http://localhost:8082/live/sk_live_8h2k_92md_71px.m3u8',
  }

  const creatorName = streamData?.user_id
    ? (streamData.user_id.startsWith('usr_') ? `Streamer #${streamData.user_id.slice(-4)}` : streamData.user_id)
    : 'Streamer Official'

  const creatorAvatar = creatorName.slice(0, 2).toUpperCase()

  const handleLikeToggle = () => {
    const newLiked = !liked
    setLiked(newLiked)
    setLikeCount((prev) => (newLiked ? prev + 1 : prev - 1))

    if (newLiked) {
      livestreamApi.sendChatMessage(streamItem.id, 'Viewer', '❤️ liked the live stream!', '❤️').catch(() => {})
    }
  }

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="content-view watch-view flix-cinema-view live-room-view">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between mb-4">
        <button
          className="back-link flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          onClick={() => router.push('/')}
        >
          <ChevronLeft size={16} /> Back to Discover
        </button>

        <div className="flex items-center gap-2">
          <span className="live-status-pill bg-rose-500/15 text-rose-400 border border-rose-500/30 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 animate-pulse">
            <Radio size={13} className="text-rose-500" /> BROADCASTING LIVE
          </span>
          <span className="flix-tag bg-coral/15 text-coral border border-coral/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Sparkles size={13} /> 1080p 60fps
          </span>
        </div>
      </div>

      {/* Main Grid: Cinema Player + Docked Live Chat */}
      <div className="watch-grid">
        <div className="watch-main-col">
          {/* Cinema Live Player Wrapper */}
          <div className="cinema-player-wrapper live-player-glow">
            <Player
              item={{
                ...streamItem,
                live: true,
              }}
              hlsUrl={streamItem.hls_url || streamItem.hlsUrl}
            />
          </div>

          {/* Title & Live Metadata Card */}
          <div className="cinema-meta-card">
            <div className="watch-title-block">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <LiveBadge />
                <span className="category-pill">{streamItem.category || 'Live'}</span>
                <span className="status-pill text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                  <Clock size={14} /> Uptime: {streamItem.duration || '01:24:10'}
                </span>
              </div>

              <h1 className="cinema-title">{streamItem.title}</h1>

              <div className="cinema-stats flex items-center gap-4 text-sm text-gray-400 mt-1">
                <span className="flex items-center gap-1.5 text-coral font-bold">
                  <Users size={16} /> {streamItem.viewers_count ? streamItem.viewers_count.toLocaleString() : (streamItem.viewers || '24.8K')} watching now
                </span>
                <span>· Started {streamItem.time || '1 hour ago'}</span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="cinema-action-bar">
              <button
                className={`action-pill ${liked ? 'active-like' : ''}`}
                onClick={handleLikeToggle}
              >
                <Heart size={16} fill={liked ? 'currentColor' : 'none'} className={liked ? 'text-rose-500' : ''} />
                <span>{likeCount.toLocaleString()} Hearts</span>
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
              <Avatar text={creatorAvatar} size="large" />
              <div className="creator-details">
                <div className="flex items-center gap-1.5">
                  <strong className="text-white text-base">{creatorName}</strong>
                  <CheckCircle2 size={15} className="text-cyan-400 fill-cyan-400/20" />
                </div>
                <small className="text-gray-400 text-xs">128K Followers · Official Partner Channel</small>
              </div>
            </div>
            <button
              className={`follow-button flix-subscribe-btn ${subscribed ? 'bg-zinc-800 text-gray-300 hover:bg-zinc-700' : ''}`}
              onClick={() => setSubscribed(!subscribed)}
            >
              {subscribed ? 'Following' : 'Follow Channel'}
            </button>
          </div>

          {/* Stream Description Box */}
          <div className="cinema-description-box">
            <h3>About this stream</h3>
            <p>
              {streamItem.description ||
                'Welcome to the official live stream room! Join the community chat, ask questions, and enjoy high-definition low-latency streaming broadcasted via SRS & PipeVid architecture.'}
            </p>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="desc-tag">#LiveStream</span>
              <span className="desc-tag">#{streamItem.category || 'Science'}</span>
              <span className="desc-tag">#PipeVidLive</span>
              <span className="desc-tag">#InteractiveChat</span>
            </div>
          </div>

          {/* Other Active Streams Grid */}
          <section className="mt-8">
            <SectionTitle
              eyebrow="More live channels"
              title="Explore active broadcasts"
              action="View all"
              onActionClick={() => router.push('/')}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherStreams.map((s) => (
                <div
                  key={s.id}
                  className="upnext-card p-3 rounded-xl bg-zinc-900/60 border border-white/5 hover:border-coral/40 transition-all cursor-pointer flex gap-3"
                  onClick={() => router.push(`/live/${s.id}`)}
                >
                  <div className="relative w-32 h-20 rounded-lg overflow-hidden shrink-0">
                    <img src={s.image} alt={s.title} className="w-full h-full object-cover" />
                    <div className="absolute top-1 left-1">
                      <LiveBadge />
                    </div>
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
                      {s.viewers}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-white text-sm font-semibold truncate hover:text-coral transition-colors">
                      {s.title}
                    </h4>
                    <p className="text-gray-400 text-xs mt-0.5">{s.creator}</p>
                    <span className="text-coral text-xs font-medium mt-1">{s.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar: Fixed Live Chat Panel */}
        <aside className="watch-sidebar">
          <div className="watch-chat-col h-full">
            <ChatPanel streamId={streamItem.id} />
          </div>
        </aside>
      </div>
    </div>
  )
}
