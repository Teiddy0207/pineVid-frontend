'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  Video,
  Eye,
  CheckCircle2,
  Share2,
  Bell,
  BellOff,
  Sparkles,
  Play,
  Grid,
  List,
  Calendar,
  Layers,
  ArrowLeft,
} from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { Avatar } from '@/src/components/common/avatar'

interface ChannelDetailViewProps {
  channelId: string
}

export function ChannelDetailView({ channelId }: ChannelDetailViewProps) {
  const router = useRouter()
  const [channelData, setChannelData] = useState<any>(null)
  const [videos, setVideos] = useState<BackendVideoResponse[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false)
  const [subscriberCount, setSubscriberCount] = useState<number>(0)
  const [copied, setCopied] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [viewMode, setViewMode] = useState<'grid' | 'grouped'>('grid')

  useEffect(() => {
    // Check local subscription state
    const subKey = `pipevid_sub_${channelId}`
    const savedSub = localStorage.getItem(subKey)
    if (savedSub === 'true') {
      setIsSubscribed(true)
    }

    setLoading(true)

    // 1. Fetch channel profile info
    videoApi
      .getChannelDetails(channelId)
      .then((res) => {
        if (res) {
          setChannelData(res)
          const baseSub = res.subscribers_count || 1280
          setSubscriberCount(savedSub === 'true' ? baseSub + 1 : baseSub)
        }
      })
      .catch((err) => {
        console.error('[ChannelDetailView] Failed to load channel info:', err)
        // Fallback for custom username
        const fallbackName = channelId.replace(/%20/g, ' ')
        setChannelData({
          id: channelId,
          username: fallbackName,
          email: `${fallbackName.toLowerCase().replace(/[^a-z0-9]/g, '')}@pipevid.internal`,
          avatar: '',
          bio: 'Verified Content Creator on PipeVid platform.',
          subscribers_count: 1420,
          total_videos: 0,
          total_views: 0,
          created_at: new Date().toISOString(),
        })
        setSubscriberCount(savedSub === 'true' ? 1421 : 1420)
      })

    // 2. Fetch creator videos
    videoApi
      .getVideosByCreator(channelId, 1, 50)
      .then((res) => {
        if (res && res.data) {
          setVideos(res.data)
        }
        setLoading(false)
      })
      .catch((err) => {
        console.error('[ChannelDetailView] Failed to load creator videos:', err)
        setLoading(false)
      })
  }, [channelId])

  const handleSubscribeToggle = () => {
    const nextState = !isSubscribed
    setIsSubscribed(nextState)
    setSubscriberCount((prev) => (nextState ? prev + 1 : prev - 1))
    localStorage.setItem(`pipevid_sub_${channelId}`, nextState ? 'true' : 'false')
  }

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Extract unique categories from videos
  const availableCategories = useMemo(() => {
    const catSet = new Set<string>()
    catSet.add('All')
    videos.forEach((v) => {
      if (v.category) catSet.add(v.category)
    })
    return Array.from(catSet)
  }, [videos])

  // Filtered videos based on selected tab
  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'All') return videos
    return videos.filter((v) => v.category === selectedCategory)
  }, [videos, selectedCategory])

  // Grouped videos by category for section view
  const groupedVideos = useMemo(() => {
    const map: Record<string, BackendVideoResponse[]> = {}
    videos.forEach((v) => {
      const cat = v.category || 'General'
      if (!map[cat]) map[cat] = []
      map[cat].push(v)
    })
    return map
  }, [videos])

  const displayName = channelData?.username || channelId.replace(/%20/g, ' ')
  const handleName = `@${displayName.toLowerCase().replace(/[^a-z0-9]/g, '')}`

  return (
    <div className="content-view channel-detail-view space-y-6 pb-12">
      {/* Top Navigation / Back Button */}
      <button
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors py-1"
        onClick={() => router.push('/channels')}
      >
        <ArrowLeft size={16} /> Back to Channels List
      </button>

      {/* Hero Channel Card */}
      <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-zinc-900/80 shadow-2xl">
        {/* Cover / Banner */}
        <div className="h-44 md:h-56 bg-gradient-to-r from-coral/40 via-purple-900/50 to-cyan-900/40 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-rose-500/20 via-transparent to-black/60" />
          <div className="absolute top-4 right-4 flex gap-2">
            <span className="bg-black/40 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles size={13} className="text-amber-400" /> Official Channel
            </span>
          </div>
        </div>

        {/* Channel Details Header Bar */}
        <div className="px-6 pb-6 pt-0 relative flex flex-col md:flex-row items-start md:items-end justify-between gap-6 -mt-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
            {/* Avatar */}
            <div className="relative group">
              {channelData?.avatar ? (
                <img
                  src={channelData.avatar}
                  alt={displayName}
                  className="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-zinc-950 shadow-2xl ring-2 ring-coral/50"
                />
              ) : (
                <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl border-4 border-zinc-950 shadow-2xl ring-2 ring-coral/50 overflow-hidden">
                  <Avatar text={displayName.slice(0, 2).toUpperCase()} size="large" />
                </div>
              )}
              <span className="absolute bottom-2 right-2 w-4 h-4 bg-emerald-500 rounded-full border-2 border-zinc-950 shadow" title="Online" />
            </div>

            {/* Name & Stats */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                  {displayName}
                </h1>
                <CheckCircle2 size={20} className="text-cyan-400 fill-cyan-400/20" />
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-coral/15 border border-coral/30 text-coral font-bold">
                  Verified Creator
                </span>
              </div>

              <p className="text-sm font-medium text-zinc-400">{handleName}</p>

              {/* Stat Pills */}
              <div className="flex items-center gap-4 text-xs text-zinc-300 pt-1 flex-wrap">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Users size={14} className="text-coral" />
                  {subscriberCount.toLocaleString()} subscribers
                </span>
                <span className="text-zinc-600">•</span>
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Video size={14} className="text-cyan-400" />
                  {videos.length} videos
                </span>
                <span className="text-zinc-600">•</span>
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Eye size={14} className="text-purple-400" />
                  {(channelData?.total_views || videos.reduce((acc, v) => acc + (v.views || 0), 0)).toLocaleString()} total views
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 w-full sm:w-auto self-stretch md:self-end">
            <button
              onClick={handleSubscribeToggle}
              className={`flex-1 sm:flex-initial px-6 py-3 rounded-2xl text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg ${
                isSubscribed
                  ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/15'
                  : 'bg-gradient-to-r from-coral via-rose-500 to-pink-600 hover:opacity-95 text-white shadow-coral/25'
              }`}
            >
              {isSubscribed ? (
                <>
                  <BellOff size={15} /> Subscribed
                </>
              ) : (
                <>
                  <Bell size={15} /> Subscribe Channel
                </>
              )}
            </button>

            <button
              onClick={handleShare}
              className="p-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/10 text-zinc-300 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5"
              title="Share Channel"
            >
              <Share2 size={16} />
              <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        {/* Bio / Description strip */}
        <div className="px-6 py-3 border-t border-white/5 bg-black/20 flex items-center justify-between text-xs text-zinc-400">
          <p className="line-clamp-1">{channelData?.bio || 'Creator content channel on PipeVid Platform.'}</p>
          <span className="flex items-center gap-1 shrink-0 text-zinc-500">
            <Calendar size={13} /> Joined {channelData?.created_at ? new Date(channelData.created_at).getFullYear() : '2026'}
          </span>
        </div>
      </div>

      {/* Videos Section Header & Category Filters */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Video className="text-coral" size={20} /> Creator Videos ({filteredVideos.length})
            </h2>
            <p className="text-xs text-zinc-400">Explore videos published by {displayName} split by category</p>
          </div>

          {/* View mode switcher */}
          <div className="flex items-center bg-zinc-900 border border-white/10 p-1 rounded-xl gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'grid' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Grid size={14} /> Category Grid
            </button>
            <button
              onClick={() => setViewMode('grouped')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'grouped' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers size={14} /> Grouped by Category
            </button>
          </div>
        </div>

        {/* Category Pills Bar */}
        {viewMode === 'grid' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  selectedCategory === cat
                    ? 'bg-coral/20 border-coral text-white shadow-md shadow-coral/10'
                    : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:border-white/20 hover:text-white'
                }`}
              >
                {cat} {cat === 'All' ? `(${videos.length})` : `(${videos.filter((v) => v.category === cat).length})`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Videos Display: Grid View vs Grouped View */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-zinc-900 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : viewMode === 'grid' ? (
        filteredVideos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} onSelect={() => router.push(`/watch/${video.id}`)} />
            ))}
          </div>
        ) : (
          <EmptyCategoryState category={selectedCategory} />
        )
      ) : (
        /* Grouped by Category View */
        <div className="space-y-8">
          {Object.entries(groupedVideos).map(([catName, catVideos]) => (
            <div key={catName} className="space-y-4 bg-zinc-900/40 border border-white/5 rounded-3xl p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-coral inline-block" />
                  {catName} Category
                  <span className="text-xs font-normal text-zinc-400">({catVideos.length} videos)</span>
                </h3>
                <button
                  onClick={() => {
                    setViewMode('grid')
                    setSelectedCategory(catName)
                  }}
                  className="text-xs text-coral hover:underline font-semibold"
                >
                  View all in {catName} →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {catVideos.map((video) => (
                  <VideoCard key={video.id} video={video} onSelect={() => router.push(`/watch/${video.id}`)} />
                ))}
              </div>
            </div>
          ))}

          {Object.keys(groupedVideos).length === 0 && <EmptyCategoryState category="All" />}
        </div>
      )}
    </div>
  )
}

function VideoCard({ video, onSelect }: { video: BackendVideoResponse; onSelect: () => void }) {
  const thumbUrl =
    video.thumbnail_url ||
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80'

  return (
    <article
      onClick={onSelect}
      className="group cursor-pointer rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 hover:border-coral/40 hover:shadow-xl hover:shadow-coral/5 transition-all duration-300 flex flex-col"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden bg-zinc-950">
        <img
          src={thumbUrl}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-coral/90 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
            <Play size={20} className="fill-white translate-x-0.5" />
          </div>
        </div>

        {/* Category Pill */}
        <span className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md text-coral text-[10px] font-bold px-2 py-0.5 rounded-md border border-coral/30">
          {video.category || 'VOD'}
        </span>

        {/* Duration */}
        <span className="absolute bottom-2.5 right-2.5 bg-black/80 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md backdrop-blur-sm">
          {video.duration || '00:00'}
        </span>
      </div>

      {/* Content */}
      <div className="p-3.5 flex flex-col justify-between flex-1 space-y-2">
        <h4 className="text-sm font-bold text-white line-clamp-2 group-hover:text-coral transition-colors leading-snug">
          {video.title}
        </h4>

        <div className="flex items-center justify-between text-xs text-zinc-400 pt-1 border-t border-white/5">
          <span className="flex items-center gap-1 text-zinc-400">
            <Eye size={13} className="text-zinc-500" /> {(video.views || 0).toLocaleString()} views
          </span>
          <span>{video.created_at ? new Date(video.created_at).toLocaleDateString() : 'Recently'}</span>
        </div>
      </div>
    </article>
  )
}

function EmptyCategoryState({ category }: { category: string }) {
  return (
    <div className="p-12 rounded-3xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-6 space-y-3">
      <div className="w-14 h-14 rounded-2xl bg-coral/10 border border-coral/20 flex items-center justify-center text-coral mb-1">
        <Video size={28} />
      </div>
      <h3 className="text-white font-bold text-base">No Videos Found in "{category}"</h3>
      <p className="text-xs text-zinc-400 max-w-sm">
        This content creator hasn't published any videos in this category yet. Select another category tab above to view videos.
      </p>
    </div>
  )
}
