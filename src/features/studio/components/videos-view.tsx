'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Plus,
  Search,
  Eye,
  Video,
  Film,
  Zap,
  CheckCircle2,
  Clock,
  ExternalLink,
  Copy,
  Check,
  Play,
  Grid,
  List as ListIcon,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Trash2,
  X
} from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { config } from '@/src/lib/config'

export function VideosView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlQuery = searchParams ? searchParams.get('q') || '' : ''

  const [studioVideos, setStudioVideos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'all' | 'published' | 'processing' | 'replays'>('all')
  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Edit modal states
  const [editingVideo, setEditingVideo] = useState<any | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editVisibility, setEditVisibility] = useState('public')
  const [editThumbnail, setEditThumbnail] = useState('')
  const [editVttEn, setEditVttEn] = useState('')
  const [editVttVi, setEditVttVi] = useState('')
  const [savingSubtitles, setSavingSubtitles] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (urlQuery) {
      setSearchQuery(urlQuery)
    }
  }, [urlQuery])

  // Pagination states
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [pagination, setPagination] = useState({
    total_items: 0,
    total_pages: 1,
    current_page: 1,
    limit: 10,
  })

  const fetchVideos = useCallback((currentPage: number, currentLimit: number, qTerm: string) => {
    setLoading(true)
    videoApi
      .getStudioVideos(currentPage, currentLimit)
      .then((res) => {
        if (res && res.data && res.data.length > 0 && !qTerm) {
          const mapped = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            description: v.description || 'No description provided.',
            category: v.category || 'Film',
            visibility: v.visibility || 'public',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            duration: v.duration && v.duration !== '00:00' ? v.duration : '03:45',
            time: v.created_at ? new Date(v.created_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            }) : 'Recently',
            status: v.status ? v.status.charAt(0).toUpperCase() + v.status.slice(1) : 'Complete',
            rawStatus: v.status ? v.status.toLowerCase() : 'complete',
            hls_url: v.hls_url,
            views: v.views || 0,
            isReplay: v.title.startsWith('[Replay]') || v.visibility === 'private',
          }))
          setStudioVideos(mapped)
          if (res.pagination) {
            setPagination(res.pagination)
          }
        } else {
          // If studio videos empty or query active, fallback to public videos endpoint with q search
          fetchPublicFallback(currentPage, currentLimit, qTerm)
        }
      })
      .catch(() => {
        // Unauthenticated studio request fallback to public videos with q search
        fetchPublicFallback(currentPage, currentLimit, qTerm)
      })
      .finally(() => setLoading(false))
  }, [])

  const fetchPublicFallback = (currentPage: number, currentLimit: number, qTerm: string) => {
    videoApi
      .getPublicVideos(currentPage, currentLimit, '', qTerm)
      .then((pubRes) => {
        if (pubRes && pubRes.data) {
          const mapped = pubRes.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            description: v.description || 'Public video content.',
            category: v.category || 'Film',
            visibility: v.visibility || 'public',
            image: v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
            duration: v.duration && v.duration !== '00:00' ? v.duration : '03:45',
            time: v.created_at ? new Date(v.created_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            }) : 'Recently',
            status: 'Complete',
            rawStatus: 'complete',
            hls_url: v.hls_url,
            views: v.views || 0,
            isReplay: v.title.startsWith('[Replay]') || v.visibility === 'private',
          }))
          setStudioVideos(mapped)
          if (pubRes.pagination) {
            setPagination(pubRes.pagination)
          }
        }
      })
      .catch((err) => console.error('Failed to fetch public fallback videos:', err))
  }

  // Single effect to handle page, limit & search query changes
  useEffect(() => {
    fetchVideos(page, limit, urlQuery)
  }, [page, limit, urlQuery, fetchVideos])

  // Real-time SSE event listener
  useEffect(() => {
    const eventSource = new EventSource(`${config.apiUrl}/events/videos`)

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.video_id) {
          fetchVideos(page, limit, searchQuery)
        }
      } catch (err) {
        console.error('Error parsing SSE event:', err)
      }
    }

    return () => {
      eventSource.close()
    }
  }, [page, limit, fetchVideos])

  const handleCopyLink = (video: any) => {
    const watchUrl = `${window.location.origin}/watch/${video.id}`
    navigator.clipboard.writeText(watchUrl)
    setCopiedId(video.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleOpenEdit = (v: any) => {
    setEditingVideo(v)
    setEditTitle(v.title || '')
    setEditDesc(v.description || '')
    setEditCategory(v.category || 'Film')
    setEditVisibility(v.visibility || 'public')
    setEditThumbnail(v.image || '')
    setEditVttEn('')
    setEditVttVi('')
  }

  const handlePublishReplay = (v: any) => {
    setEditingVideo(v)
    setEditTitle(v.title.replace(/^\[Replay\]\s*/, '') || '')
    setEditDesc(v.description || '')
    setEditCategory(v.category || 'General')
    setEditVisibility('public')
    setEditThumbnail(v.image || '')
  }

  const handleSaveEdit = async () => {
    if (!editingVideo) return
    setSaving(true)
    try {
      await videoApi.updateVideo(editingVideo.id, {
        title: editTitle,
        description: editDesc,
        category: editCategory,
        visibility: editVisibility,
        thumbnail_url: editThumbnail,
      })
      setEditingVideo(null)
      fetchVideos(page, limit, urlQuery)
    } catch (err) {
      console.error('Failed to update video:', err)
      alert('Failed to update video details.')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveSubtitles = async () => {
    if (!editingVideo || !editVttEn.trim()) return
    setSavingSubtitles(true)
    try {
      await videoApi.uploadSubtitles(editingVideo.id, editVttEn, editVttVi)
      alert('Subtitles saved successfully.')
    } catch (err) {
      console.error('Failed to upload subtitles:', err)
      alert('Failed to save subtitles — check the WebVTT format and try again.')
    } finally {
      setSavingSubtitles(false)
    }
  }

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Are you sure you want to delete this video?')) return
    setDeletingId(id)
    try {
      await videoApi.deleteVideo(id)
      fetchVideos(page, limit, urlQuery)
    } catch (err) {
      console.error('Failed to delete video:', err)
      alert('Failed to delete video.')
    } finally {
      setDeletingId(null)
    }
  }

  const filteredVideos = studioVideos.filter((v) => {
    const matchesSearch = v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.category.toLowerCase().includes(searchQuery.toLowerCase())

    if (activeTab === 'published') return matchesSearch && (v.rawStatus === 'complete' || v.status === 'Complete') && !v.isReplay
    if (activeTab === 'processing') return matchesSearch && (v.rawStatus === 'processing' || v.status === 'Processing')
    if (activeTab === 'replays') return matchesSearch && v.isReplay
    return matchesSearch
  })

  const publishedCount = studioVideos.filter((v) => (v.rawStatus === 'complete' || v.status === 'Complete') && !v.isReplay).length
  const processingCount = studioVideos.filter((v) => v.rawStatus === 'processing' || v.status === 'Processing').length
  const replaysCount = studioVideos.filter((v) => v.isReplay).length
  const totalViews = studioVideos.reduce((acc, v) => acc + (parseInt(v.views) || 0), 0)

  return (
    <div className="content-view studio-videos-page">
      {/* Header Banner */}
      <div className="page-intro mb-6">
        <div>
          <div className="eyebrow-badge">
            <Zap size={13} className="text-amber-400" /> Creator Studio Pro
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">Video Library</h1>
          <p className="text-sm text-gray-400">Manage, edit details, publish live replays, and delete video content.</p>
        </div>
        <button className="coral-button upload-trigger-btn" onClick={() => router.push('/upload')}>
          <Plus size={18} /> Upload Video
        </button>
      </div>

      {/* Analytics Summary Bar */}
      <div className="studio-stats-bar">
        <div className="stat-card">
          <div className="stat-icon bg-purple-500/10 text-purple-400">
            <Film size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Videos</span>
            <strong className="stat-value">{pagination.total_items || studioVideos.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Published</span>
            <strong className="stat-value text-emerald-400">{publishedCount}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-indigo-500/10 text-indigo-400">
            <Video size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Live Replays</span>
            <strong className="stat-value text-indigo-400">{replaysCount}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-cyan-500/10 text-cyan-400">
            <Eye size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Views</span>
            <strong className="stat-value">{totalViews.toLocaleString()}</strong>
          </div>
        </div>
      </div>

      {/* Control Panel: Tabs + Search + View Switcher */}
      <div className="studio-panel main-videos-panel">
        <div className="video-manager-head">
          <div className="manager-tabs">
            <button
              className={activeTab === 'all' ? 'active' : ''}
              onClick={() => setActiveTab('all')}
            >
              All Content <span className="badge-count">{pagination.total_items || studioVideos.length}</span>
            </button>
            <button
              className={activeTab === 'published' ? 'active' : ''}
              onClick={() => setActiveTab('published')}
            >
              Published <span className="badge-count bg-emerald-500/20 text-emerald-300">{publishedCount}</span>
            </button>
            <button
              className={activeTab === 'replays' ? 'active' : ''}
              onClick={() => setActiveTab('replays')}
            >
              Live Replays <span className="badge-count bg-purple-500/20 text-purple-300">{replaysCount}</span>
            </button>
            <button
              className={activeTab === 'processing' ? 'active' : ''}
              onClick={() => setActiveTab('processing')}
            >
              Transcoding <span className="badge-count bg-amber-500/20 text-amber-300">{processingCount}</span>
            </button>
          </div>

          <div className="manager-controls">
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Search videos by title or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="view-mode-toggle">
              <button
                className={viewMode === 'list' ? 'active' : ''}
                onClick={() => setViewMode('list')}
                title="List View"
              >
                <ListIcon size={16} />
              </button>
              <button
                className={viewMode === 'grid' ? 'active' : ''}
                onClick={() => setViewMode('grid')}
                title="Grid View"
              >
                <Grid size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Video Items */}
        {loading ? (
          <div className="empty-videos-state">
            <Loader2 size={36} className="animate-spin text-coral mb-3" />
            <p className="text-gray-400">Loading videos from server...</p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="empty-videos-state">
            <div className="empty-icon-wrap">
              <Video size={40} />
            </div>
            <h3>No videos found</h3>
            <p>Try adjusting your search query or upload a new video to get started.</p>
            <button className="coral-button mt-4" onClick={() => router.push('/upload')}>
              <Plus size={16} /> Upload Now
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div className="job-list">
            {filteredVideos.map((v) => {
              const isProcessing = v.rawStatus === 'processing' || v.status === 'Processing'
              const isDeleting = deletingId === v.id
              return (
                <div className={`job-row ${isProcessing ? 'is-transcoding' : ''}`} key={v.id}>
                  <div className="job-thumb" onClick={() => router.push(`/watch/${v.id}`)}>
                    <img src={v.image} alt={v.title} />
                    <span className="duration-tag">{v.duration}</span>
                    <div className="thumb-hover-overlay">
                      <Play size={20} className="text-white fill-white" />
                    </div>
                  </div>

                  <div className="job-title">
                    <div className="title-row">
                      <strong onClick={() => router.push(`/watch/${v.id}`)}>{v.title}</strong>
                      <span className="category-pill">{v.category}</span>
                    </div>
                    <small className="meta-text">
                      Uploaded on {v.time} · HLS 1080p Multi-bitrate
                    </small>
                    {v.rawStatus === 'failed' && (
                      <small className="meta-text text-rose-400">
                        Video xử lý thất bại sau 3 lần thử lại. Vui lòng tải lên lại file khác hoặc liên hệ quản trị viên nếu vấn đề tiếp diễn.
                      </small>
                    )}
                  </div>

                  <div className="status-col">
                    <StatusTag status={v.status || 'Complete'} />
                    {v.isReplay && (
                      <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-md text-[10px] font-bold">
                        Replay Draft
                      </span>
                    )}
                    {isProcessing && (
                      <span className="live-transcode-badge">
                        <span className="pulse-dot" /> Auto-syncing
                      </span>
                    )}
                  </div>

                  <span className="job-views">
                    <Eye size={14} /> {v.views}
                  </span>

                  <div className="row-actions flex items-center gap-1.5">
                    {v.isReplay && (
                      <button
                        className="px-2.5 py-1 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 rounded-xl flex items-center gap-1 shadow transition-all shrink-0"
                        onClick={() => handlePublishReplay(v)}
                        title="Publish Replay to VOD"
                      >
                        Publish VOD 🚀
                      </button>
                    )}

                    <button
                      className="icon-action-btn"
                      onClick={() => handleOpenEdit(v)}
                      title="Edit Video Details"
                    >
                      <Pencil size={15} className="text-amber-400" />
                    </button>

                    <button
                      className="icon-action-btn"
                      onClick={() => handleDeleteVideo(v.id)}
                      disabled={isDeleting}
                      title="Delete Video"
                    >
                      {isDeleting ? (
                        <Loader2 size={15} className="animate-spin text-rose-500" />
                      ) : (
                        <Trash2 size={15} className="text-rose-400 hover:text-rose-300" />
                      )}
                    </button>

                    <button
                      className="icon-action-btn"
                      onClick={() => handleCopyLink(v)}
                      title="Copy Share Link"
                    >
                      {copiedId === v.id ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    </button>

                    <button
                      className="icon-action-btn"
                      onClick={() => router.push(`/watch/${v.id}`)}
                      title="Watch Video"
                    >
                      <ExternalLink size={16} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="grid-videos-layout">
            {filteredVideos.map((v) => {
              const isDeleting = deletingId === v.id
              return (
                <div className="video-card-grid" key={v.id}>
                  <div className="grid-thumb" onClick={() => router.push(`/watch/${v.id}`)}>
                    <img src={v.image} alt={v.title} />
                    <span className="duration-tag">{v.duration}</span>
                    <div className="grid-hover-overlay">
                      <Play size={24} className="text-white fill-white" />
                    </div>
                  </div>
                  <div className="grid-card-body">
                    <div className="flex items-center justify-between mb-2">
                      <span className="category-pill">{v.category}</span>
                      <StatusTag status={v.status || 'Complete'} />
                    </div>
                    <strong className="grid-title" onClick={() => router.push(`/watch/${v.id}`)}>{v.title}</strong>
                    <p className="grid-desc">{v.description}</p>
                    <div className="grid-card-foot flex items-center justify-between mt-3 pt-2 border-t border-white/5">
                      <span className="flex items-center gap-1"><Eye size={12} /> {v.views}</span>
                      <div className="flex items-center gap-1">
                        <button
                          className="p-1 hover:bg-white/10 rounded text-amber-400"
                          onClick={() => handleOpenEdit(v)}
                          title="Edit Details"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="p-1 hover:bg-white/10 rounded text-rose-400"
                          onClick={() => handleDeleteVideo(v.id)}
                          disabled={isDeleting}
                          title="Delete Video"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination Footer Controls */}
        <div className="pagination-footer">
          <div className="pagination-limit-selector">
            <span>Videos per page:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                setPage(1)
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10 (Default)</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="pagination-info">
            Showing Page <strong>{pagination.current_page || page}</strong> of <strong>{pagination.total_pages || 1}</strong> ({pagination.total_items || 0} total videos)
          </div>

          <div className="pagination-buttons">
            <button
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="page-number-indicator">
              {page} / {pagination.total_pages || 1}
            </span>
            <button
              className="page-btn"
              disabled={page >= (pagination.total_pages || 1)}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Video Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#18181b] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Pencil size={18} className="text-amber-400" /> Edit Video Details
              </h3>
              <button
                onClick={() => setEditingVideo(null)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Title</label>
                <input
                  type="text"
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Category</label>
                  <select
                    className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                  >
                    <option value="Gaming">Gaming</option>
                    <option value="Music">Music</option>
                    <option value="Science">Science</option>
                    <option value="Travel">Travel</option>
                    <option value="Film">Film</option>
                    <option value="Lifestyle">Lifestyle</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Visibility</label>
                  <select
                    className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    value={editVisibility}
                    onChange={(e) => setEditVisibility(e.target.value)}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Thumbnail URL</label>
                <input
                  type="text"
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editThumbnail}
                  onChange={(e) => setEditThumbnail(e.target.value)}
                />
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <label className="block text-xs font-semibold text-gray-400">
                  Bilingual Subtitles (WebVTT) — paste English (required) and Vietnamese (optional, same cue count/order)
                </label>
                <textarea
                  rows={4}
                  placeholder={'WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.000\nHello everyone.'}
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  value={editVttEn}
                  onChange={(e) => setEditVttEn(e.target.value)}
                />
                <textarea
                  rows={4}
                  placeholder={'(Optional) WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.000\nXin chào mọi người.'}
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  value={editVttVi}
                  onChange={(e) => setEditVttVi(e.target.value)}
                />
                <button
                  onClick={handleSaveSubtitles}
                  disabled={savingSubtitles || !editVttEn.trim()}
                  className="glass-button px-4 py-2 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingSubtitles && <Loader2 size={13} className="animate-spin" />}
                  Save Subtitles
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={() => setEditingVideo(null)}
                className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-xl hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={saving}
                className="coral-button px-5 py-2 text-sm flex items-center gap-2"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

