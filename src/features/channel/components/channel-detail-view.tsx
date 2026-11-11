'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  Video,
  Eye,
  Share2,
  Bell,
  BellOff,
  Play,
  Grid,
  List,
  Calendar,
  Layers,
  ArrowLeft,
  Rows3,
  Library,
} from 'lucide-react'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { useToast } from '@/src/components/common/toast-provider'
import { followApi } from '@/src/lib/api/follow'
import { authApi } from '@/src/lib/api/auth'
import { getAuthToken } from '@/src/lib/api/client'
import { postApi, PostItem } from '@/src/lib/api/post'
import { PostComposer } from './post-composer'
import { PostCard } from './post-card'

interface ChannelDetailViewProps {
  channelId: string
}

type WallEntry =
  | { kind: 'video'; createdAt: string; video: BackendVideoResponse }
  | { kind: 'post'; createdAt: string; post: PostItem }

export function ChannelDetailView({ channelId }: ChannelDetailViewProps) {
  const router = useRouter()
  const toast = useToast()
  const [channelData, setChannelData] = useState<any>(null)
  const [videos, setVideos] = useState<BackendVideoResponse[]>([])
  const [posts, setPosts] = useState<PostItem[]>([])
  const [viewerId, setViewerId] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false)
  const [subscriberCount, setSubscriberCount] = useState<number>(0)
  const [followBusy, setFollowBusy] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)
  const loadGeneration = useRef(0)
  const [channelError, setChannelError] = useState(false)
  const [postsError, setPostsError] = useState(false)
  const [videosError, setVideosError] = useState(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [mainTab, setMainTab] = useState<'wall' | 'videos'>('wall')
  const [viewMode, setViewMode] = useState<'grid' | 'grouped'>('grid')

  const loadChannel = useCallback(async () => {
    const generation = ++loadGeneration.current
    setLoading(true)
    setChannelError(false)
    setPostsError(false)
    setVideosError(false)
    setChannelData(null)
    setPosts([])
    setVideos([])
    try {
      const channel = await videoApi.getChannelDetails(channelId)
      if (generation !== loadGeneration.current) return
      if (!channel?.id) throw new Error('Channel not found')
      setChannelData(channel)
      setIsSubscribed(!!channel.is_following)
      setSubscriberCount(channel.subscribers_count || 0)
      const [videoResult, postResult] = await Promise.allSettled([
        videoApi.getVideosByCreator(channel.id, 1, 50),
        postApi.listUserPosts(channel.id, 1, 50),
      ])
      if (generation !== loadGeneration.current) return
      if (videoResult.status === 'fulfilled') setVideos(videoResult.value.data || [])
      else setVideosError(true)
      if (postResult.status === 'fulfilled') setPosts(postResult.value.data || [])
      else setPostsError(true)
    } catch (err) {
      if (generation === loadGeneration.current) setChannelError(true)
    } finally {
      if (generation === loadGeneration.current) setLoading(false)
    }
  }, [channelId])

  useEffect(() => {
    void loadChannel()
    return () => { loadGeneration.current++ }
  }, [loadChannel])

  useEffect(() => {
    let cancelled = false
    setViewerId(null)
    if (getAuthToken()) {
      authApi.getProfile().then((profile) => { if (!cancelled) setViewerId(profile.id) }).catch(() => {})
    }
    return () => { cancelled = true }
  }, [channelId])

  // The URL may carry the channel's id or its username, so compare against
  // the resolved channel id. The owner gets the post composer and a
  // "manage videos" button instead of Follow (you can't follow yourself).
  const isOwnWall = !!viewerId && (viewerId === channelData?.id || viewerId === channelId)

  const wallEntries: WallEntry[] = useMemo(() => {
    const entries: WallEntry[] = [
      ...videos.map((video): WallEntry => ({ kind: 'video', createdAt: video.created_at, video })),
      ...posts.map((post): WallEntry => ({ kind: 'post', createdAt: post.created_at, post })),
    ]
    return entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [videos, posts])

  const handlePostCreated = (post: PostItem) => {
    setPosts((prev) => [post, ...prev])
  }

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId))
  }

  const handleSubscribeToggle = async () => {
    if (followBusy || isOwnWall) return
    if (!getAuthToken()) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    setFollowBusy(true)
    try {
      const res = await followApi.toggleFollow(channelData?.id || channelId)
      setIsSubscribed(res.following)
      setSubscriberCount(res.followers_count)
    } catch (err) {
      console.error('[ChannelDetailView] Failed to toggle follow:', err)
      toast.error('Không thể theo dõi kênh này. Vui lòng thử lại.')
    } finally {
      setFollowBusy(false)
    }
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

  if (channelError) {
    return <div role="alert" className="content-view p-8 text-zinc-300">
      <p>Không thể tải thông tin kênh. Vui lòng thử lại.</p>
      <button className="glass-button mt-3" onClick={() => void loadChannel()}>Thử lại</button>
    </div>
  }

  return (
    <div className="content-view channel-detail-view space-y-6 pb-12">
      {/* Top Navigation / Back Button */}
      <button
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors py-1"
        onClick={() => router.push('/channels')}
      >
        <ArrowLeft size={16} /> Về danh sách Kênh
      </button>

      {/* Hero Channel Card */}
      <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-zinc-900/80 shadow-2xl">
        {/* Cover / Banner */}
        <div className="h-44 md:h-56 bg-zinc-900 relative overflow-hidden">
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
                  className="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-zinc-950 shadow-2xl"
                />
              ) : (
                <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl border-4 border-zinc-950 bg-[#3a3646] flex items-center justify-center text-3xl font-bold text-white">
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Name & Stats */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                  {displayName}
                </h1>
              </div>

              <p className="text-sm font-medium text-zinc-400">{handleName}</p>

              {/* Stat Pills */}
              <div className="flex items-center gap-4 text-xs text-zinc-300 pt-1 flex-wrap">
                <span className="flex items-center gap-2 font-black text-white text-base">
                  <Users size={16} className="text-zinc-500" />
                  {subscriberCount.toLocaleString()}
                  <span className="text-xs font-semibold text-zinc-400">người theo dõi</span>
                </span>
                <span className="text-zinc-600">•</span>
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Video size={14} className="text-zinc-500" />
                  {videos.length} video
                </span>
                <span className="text-zinc-600">•</span>
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Eye size={14} className="text-zinc-500" />
                  {(channelData?.total_views || videos.reduce((acc, v) => acc + (v.views || 0), 0)).toLocaleString()} lượt xem
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 w-full sm:w-auto self-stretch md:self-end">
            {isOwnWall ? (
              <button
                onClick={() => router.push('/videos')}
                className="flex-1 sm:flex-initial px-6 py-4 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/15"
              >
                <Library size={17} /> Quản lý video
              </button>
            ) : (
              <button
                onClick={handleSubscribeToggle}
                disabled={followBusy}
                className={`flex-1 sm:flex-initial px-8 py-4 rounded-2xl text-sm font-black tracking-wide transition-all duration-300 flex items-center justify-center gap-2.5 shadow-xl disabled:opacity-60 disabled:cursor-not-allowed hover:scale-[1.03] active:scale-[0.98] ${
                  isSubscribed
                    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/15'
                    : 'bg-coral hover:opacity-95 text-white'
                }`}
              >
                {isSubscribed ? (
                  <>
                    <BellOff size={17} /> Đang theo dõi
                  </>
                ) : (
                  <>
                    <Bell size={17} /> Theo dõi kênh
                  </>
                )}
              </button>
            )}

            <button
              onClick={handleShare}
              className="p-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/10 text-zinc-300 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5"
              title="Chia sẻ kênh"
            >
              <Share2 size={16} />
              <span className="hidden sm:inline">{copied ? 'Đã sao chép!' : 'Chia sẻ'}</span>
            </button>
          </div>
        </div>

        {/* Bio / Description strip */}
        <div className="px-6 py-3 border-t border-white/5 bg-black/20 flex items-center justify-between text-xs text-zinc-400">
          <p className="line-clamp-1">{channelData?.bio}</p>
          <span className="flex items-center gap-1 shrink-0 text-zinc-500">
            <Calendar size={13} /> Tham gia {channelData?.created_at ? new Date(channelData.created_at).getFullYear() : '2026'}
          </span>
        </div>
      </div>

      {/* Main Tab Switcher: Tường vs Video */}
      <div className="flex items-center bg-zinc-900 border border-white/10 p-1 rounded-xl gap-1 w-fit">
        <button
          onClick={() => setMainTab('wall')}
          className={`px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${
            mainTab === 'wall' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Rows3 size={15} /> Tường
        </button>
        <button
          onClick={() => setMainTab('videos')}
          className={`px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${
            mainTab === 'videos' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Video size={15} /> Video
        </button>
      </div>

      {mainTab === 'wall' ? (
        <div className="space-y-4 max-w-3xl">
          {(postsError || videosError) && (
            <div role="alert" className="p-4 rounded-xl bg-zinc-900 text-sm text-zinc-300">
              {postsError && <p>Không thể tải bài đăng. Vui lòng thử lại.</p>}
              {videosError && <p>Không thể tải video của kênh. Vui lòng thử lại.</p>}
              <button className="mt-2 text-coral" onClick={() => void loadChannel()}>Thử lại</button>
            </div>
          )}
          {isOwnWall && (
            <PostComposer
              authorName={channelData?.username || displayName}
              authorAvatar={channelData?.avatar}
              onPosted={handlePostCreated}
            />
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-32 rounded-xl bg-zinc-900 animate-pulse border border-white/5" />
              ))}
            </div>
          ) : wallEntries.length > 0 ? (
            <div className="space-y-4">
              {wallEntries.map((entry) =>
                entry.kind === 'video' ? (
                  <WallVideoRow
                    key={`video-${entry.video.id}`}
                    video={entry.video}
                    onSelect={() => router.push(`/watch/${entry.video.id}`)}
                  />
                ) : (
                  <PostCard key={`post-${entry.post.id}`} post={entry.post} isOwner={isOwnWall} onDeleted={handlePostDeleted} />
                )
              )}
            </div>
          ) : postsError || videosError ? null : (
            <div className="p-12 rounded-3xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-coral/10 border border-coral/20 flex items-center justify-center text-coral mb-1">
                <Rows3 size={28} />
              </div>
              <h3 className="text-white font-bold text-base">Chưa có gì trên tường</h3>
              <p className="text-xs text-zinc-400 max-w-sm">
                {isOwnWall
                  ? 'Đăng bài viết đầu tiên hoặc video để lấp đầy tường của bạn.'
                  : `${displayName} chưa đăng bài viết hoặc video nào.`}
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Videos Section Header & Category Filters */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Video className="text-coral" size={20} /> Video của nhà sáng tạo ({filteredVideos.length})
                </h2>
                <p className="text-xs text-zinc-400">Khám phá video do {displayName} đăng, phân theo thể loại</p>
              </div>

              {/* View mode switcher */}
              <div className="flex items-center bg-zinc-900 border border-white/10 p-1 rounded-xl gap-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    viewMode === 'grid' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Grid size={14} /> Lưới thể loại
                </button>
                <button
                  onClick={() => setViewMode('grouped')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    viewMode === 'grouped' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Layers size={14} /> Nhóm theo thể loại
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
                        ? 'bg-coral/20 border-coral text-white'
                        : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {cat === 'All' ? 'Tất cả' : cat} {cat === 'All' ? `(${videos.length})` : `(${videos.filter((v) => v.category === cat).length})`}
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
                      Thể loại {catName}
                      <span className="text-xs font-normal text-zinc-400">({catVideos.length} video)</span>
                    </h3>
                    <button
                      onClick={() => {
                        setViewMode('grid')
                        setSelectedCategory(catName)
                      }}
                      className="text-xs text-coral hover:underline font-semibold"
                    >
                      Xem tất cả trong {catName} →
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
        </>
      )}
    </div>
  )
}

function WallVideoRow({ video, onSelect }: { video: BackendVideoResponse; onSelect: () => void }) {
  const thumbUrl =
    video.thumbnail_url ||
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'

  return (
    <article
      onClick={onSelect}
      className="group cursor-pointer flex gap-3.5 p-3.5 rounded-xl bg-zinc-950/40 border border-zinc-800/40 hover:border-coral/40 transition-all"
    >
      <div className="relative w-40 sm:w-48 shrink-0 aspect-video overflow-hidden rounded-lg bg-zinc-900">
        <img
          src={thumbUrl}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-9 h-9 rounded-full bg-coral/90 text-white flex items-center justify-center shadow-lg">
            <Play size={16} className="fill-white translate-x-0.5" />
          </div>
        </div>
        {video.duration && (
          <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[11.5px] font-semibold px-1.5 py-0.5 rounded-md backdrop-blur-sm">
            {video.duration}
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <span className="text-[11px] font-bold text-coral mb-1">Đã đăng video mới</span>
        <h4 className="text-sm font-bold text-white line-clamp-2 group-hover:text-coral transition-colors leading-snug">
          {video.title}
        </h4>
        <div className="flex items-center gap-3 text-xs text-zinc-400 mt-2">
          <span className="flex items-center gap-1">
            <Eye size={12} className="text-zinc-500" /> {(video.views || 0).toLocaleString()} lượt xem
          </span>
          <span>{video.created_at ? new Date(video.created_at).toLocaleDateString() : 'Gần đây'}</span>
        </div>
      </div>
    </article>
  )
}

function VideoCard({ video, onSelect }: { video: BackendVideoResponse; onSelect: () => void }) {
  const thumbUrl =
    video.thumbnail_url ||
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'

  return (
    <article
      onClick={onSelect}
      className="group cursor-pointer rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 hover:border-coral/40 hover:shadow-xl transition-all duration-300 flex flex-col"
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
        <span className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md text-coral text-[11.5px] font-bold px-2 py-0.5 rounded-md border border-coral/30">
          {video.category || 'VOD'}
        </span>

        {/* Duration */}
        {video.duration && (
          <span className="absolute bottom-2.5 right-2.5 bg-black/80 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md backdrop-blur-sm">
            {video.duration}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3.5 flex flex-col justify-between flex-1 space-y-2">
        <h4 className="text-sm font-bold text-white line-clamp-2 group-hover:text-coral transition-colors leading-snug">
          {video.title}
        </h4>

        <div className="flex items-center justify-between text-xs text-zinc-400 pt-1 border-t border-white/5">
          <span className="flex items-center gap-1 text-zinc-400">
            <Eye size={13} className="text-zinc-500" /> {(video.views || 0).toLocaleString()} lượt xem
          </span>
          <span>{video.created_at ? new Date(video.created_at).toLocaleDateString() : 'Gần đây'}</span>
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
      <h3 className="text-white font-bold text-base">Không tìm thấy video nào trong "{category}"</h3>
      <p className="text-xs text-zinc-400 max-w-sm">
        Nhà sáng tạo này chưa đăng video nào trong thể loại này. Hãy chọn một thể loại khác ở trên để xem video.
      </p>
    </div>
  )
}
