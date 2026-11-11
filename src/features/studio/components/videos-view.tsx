'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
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
  X,
  RotateCcw,
  AlertCircle,
  EllipsisVertical
} from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { getAuthToken, openEventStream } from '@/src/lib/api/client'
import { useToast } from '@/src/components/common/toast-provider'

const FALLBACK_THUMB = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'

// A thumbnail URL that 404s would otherwise render its alt text inside the
// tile; swap in the placeholder once (the guard stops an error loop).
const swapToFallbackThumb = (e: React.SyntheticEvent<HTMLImageElement>) => {
  if (e.currentTarget.src !== FALLBACK_THUMB) e.currentTarget.src = FALLBACK_THUMB
}

export function VideosView() {
  const router = useRouter()
  const toast = useToast()
  const searchParams = useSearchParams()
  const urlQuery = searchParams ? searchParams.get('q') || '' : ''

  const [studioVideos, setStudioVideos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [activeTab, setActiveTab] = useState<'all' | 'published' | 'processing' | 'replays'>('all')
  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery)
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Edit modal states
  const fetchGeneration = useRef(0)
  const actionLocks = useRef(new Set<string>())
  const [publishingReplay, setPublishingReplay] = useState(false)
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
  const [retryingId, setRetryingId] = useState<string | null>(null)
  // Row whose ⋮ action menu is open (phones only; desktop shows the buttons inline).
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)

  useEffect(() => {
    if (!menuOpenId) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e.target instanceof Element && e.target.closest('.row-menu')) return
      setMenuOpenId(null)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [menuOpenId])

  useEffect(() => {
    if (urlQuery) {
      setSearchQuery(urlQuery)
      setDebouncedQuery(urlQuery)
    }
  }, [urlQuery])

  // Debounce the search box so we don't hit the server on every keystroke —
  // this drives the real server-side studio search (see fetchVideos below).
  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      setPage(1)
    }, 400)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery])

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
    const generation = ++fetchGeneration.current
    if (!getAuthToken()) { router.push('/login?next=/videos'); return }
    setLoading(true)
    videoApi
      .getStudioVideos(currentPage, currentLimit, qTerm)
      .then((res) => {
        if (generation !== fetchGeneration.current) return
        setLoadError(false)
        if (res && res.data) {
          const mapped = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            description: v.description || '',
            category: v.category || 'Film',
            visibility: v.visibility || 'public',
            image: v.thumbnail_url || FALLBACK_THUMB,
            thumbnail_url: v.thumbnail_url || '',
            replay_session_id: v.replay_session_id,
            duration: v.duration && v.duration !== '00:00' ? v.duration : '',
            // "8 tháng 10, 2026" regardless of the browser's own locale.
            time: v.created_at ? new Date(v.created_at).toLocaleDateString('vi-VN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }) : null,
            status: v.status ? v.status.charAt(0).toUpperCase() + v.status.slice(1) : 'Complete',
            rawStatus: v.status ? v.status.toLowerCase() : 'complete',
            hls_url: v.hls_url,
            views: v.views || 0,
            isReplay: Boolean(v.replay_session_id),
          }))
          setStudioVideos(mapped)
          if (res.pagination) {
            setPagination(res.pagination)
          }
        } else {
          setStudioVideos([])
        }
      })
      .catch((err) => {
        // Never fall back to the public feed here — that would render other
        // creators' videos as if they belonged to this account. Surface a
        // real error state instead.
        if (generation !== fetchGeneration.current) return
        console.error('Failed to fetch studio videos:', err)
        setStudioVideos([])
        setLoadError(true)
      })
      .finally(() => { if (generation === fetchGeneration.current) setLoading(false) })
  }, [router])

  // Single effect to handle page, limit & search query changes
  useEffect(() => {
    fetchVideos(page, limit, debouncedQuery)
  }, [page, limit, debouncedQuery, fetchVideos])

  // Real-time SSE event listener
  useEffect(() => {
    // Authenticated: the backend only pushes status changes of this
    // creator's own videos.
    return openEventStream(
      '/events/videos',
      {
        // The hub has no event replay — a message that fires while this
        // connection is down (page not mounted yet, dev-server hot reload, a
        // network blip) is lost for good. Refetch on every (re)connect so the
        // list still catches up to the real DB state without needing a manual
        // page reload.
        onOpen: () => {
          fetchVideos(page, limit, debouncedQuery)
        },
        onMessage: (event) => {
          try {
            const data = JSON.parse(event.data)
            if (data.video_id) {
              fetchVideos(page, limit, debouncedQuery)
            }
          } catch (err) {
            console.error('Error parsing SSE event:', err)
          }
        },
      },
      { auth: true }
    )
  }, [page, limit, debouncedQuery, fetchVideos])

  const handleCopyLink = async (video: any) => {
    const watchUrl = `${window.location.origin}/watch/${video.id}`
    try { await navigator.clipboard.writeText(watchUrl) }
    catch { toast.error('Không thể sao chép liên kết.'); return }
    setCopiedId(video.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleOpenEdit = (v: any) => {
    setPublishingReplay(false)
    setEditingVideo(v)
    setEditTitle(v.title || '')
    setEditDesc(v.description || '')
    setEditCategory(v.category || 'Film')
    setEditVisibility(v.visibility || 'public')
    setEditThumbnail(v.thumbnail_url || '')
    setEditVttEn('')
    setEditVttVi('')
  }

  const handlePublishReplay = (v: any) => {
    if (!v.isReplay || v.rawStatus !== 'complete' || !v.hls_url) {
      toast.error('Bản phát lại chưa sẵn sàng để xuất bản.')
      return
    }
    setEditVttEn('')
    setEditVttVi('')
    setPublishingReplay(true)
    setEditingVideo(v)
    setEditTitle(v.title.replace(/^\[Replay\]\s*/, '') || '')
    setEditDesc(v.description || '')
    setEditCategory(v.category || 'General')
    setEditVisibility('public')
    setEditThumbnail(v.thumbnail_url || '')
  }

  const handleSaveEdit = async () => {
    if (!editingVideo || saving || actionLocks.current.has('save')) return
    if (editTitle.trim().length < 3 || editTitle.trim().length > 255 || editDesc.length > 1000) {
      alert('Tiêu đề cần 3–255 ký tự; mô tả tối đa 1.000 ký tự.')
      return
    }
    actionLocks.current.add('save')
    setSaving(true)
    try {
      await videoApi.updateVideo(editingVideo.id, {
        title: editTitle.trim(),
        description: editDesc,
        category: editCategory,
        visibility: publishingReplay && editVisibility === 'public' ? editingVideo.visibility : editVisibility,
        thumbnail_url: editThumbnail,
      })
      if (publishingReplay && editVisibility === 'public') await videoApi.publishVideo(editingVideo.id)
      setEditingVideo(null)
      fetchVideos(page, limit, debouncedQuery)
    } catch (err) {
      console.error('Failed to update video:', err)
      alert('Cập nhật thông tin video thất bại.')
    } finally {
      actionLocks.current.delete('save')
      setSaving(false)
    }
  }

  const handleSaveSubtitles = async () => {
    if (!editingVideo || !editVttEn.trim() || actionLocks.current.has('subtitles')) return
    actionLocks.current.add('subtitles')
    setSavingSubtitles(true)
    try {
      await videoApi.uploadSubtitles(editingVideo.id, editVttEn, editVttVi)
      alert('Đã lưu phụ đề thành công.')
    } catch (err) {
      console.error('Failed to upload subtitles:', err)
      alert('Lưu phụ đề thất bại — vui lòng kiểm tra định dạng WebVTT và thử lại.')
    } finally {
      actionLocks.current.delete('subtitles')
      setSavingSubtitles(false)
    }
  }

  const handleDeleteVideo = async (id: string) => {
    if (actionLocks.current.has('delete')) return
    if (!confirm('Bạn có chắc chắn muốn xóa video này không?')) return
    actionLocks.current.add('delete')
    setDeletingId(id)
    try {
      await videoApi.deleteVideo(id)
      fetchVideos(page, limit, debouncedQuery)
    } catch (err) {
      console.error('Failed to delete video:', err)
      alert('Xóa video thất bại.')
    } finally {
      actionLocks.current.delete('delete')
      setDeletingId(null)
    }
  }

  const handleRetryVideo = async (id: string) => {
    if (actionLocks.current.has('retry')) return
    actionLocks.current.add('retry')
    setRetryingId(id)
    try {
      await videoApi.retryTranscode(id)
      toast.success('Đã gửi lại video để xử lý. Vui lòng đợi vài phút.')
      fetchVideos(page, limit, debouncedQuery)
    } catch (err) {
      console.error('Failed to retry transcode:', err)
      toast.error('Không thể thử lại. Vui lòng thử lại sau.')
    } finally {
      actionLocks.current.delete('retry')
      setRetryingId(null)
    }
  }

  // studioVideos is already the server-side search result for debouncedQuery —
  // this only splits that page by content-type tab.
  const filteredVideos = studioVideos.filter((v) => {
    if (activeTab === 'published') return v.rawStatus === 'complete' && v.visibility === 'public'
    if (activeTab === 'processing') return v.rawStatus === 'processing' || v.status === 'Processing'
    if (activeTab === 'replays') return v.isReplay
    return true
  })

  const publishedCount = studioVideos.filter((v) => v.rawStatus === 'complete' && v.visibility === 'public').length
  const processingCount = studioVideos.filter((v) => v.rawStatus === 'processing' || v.status === 'Processing').length
  const replaysCount = studioVideos.filter((v) => v.isReplay).length
  const totalViews = studioVideos.reduce((acc, v) => acc + (parseInt(v.views) || 0), 0)

  return (
    <div className="content-view studio-videos-page">
      {/* Header Banner */}
      <div className="page-intro mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">Thư viện video</h1>
          <p className="text-sm text-gray-400">Quản lý, chỉnh sửa thông tin, đăng bản phát lại và xóa nội dung video.</p>
        </div>
        <button className="coral-button upload-trigger-btn" onClick={() => router.push('/upload')}>
          <Plus size={18} /> Tải video lên
        </button>
      </div>

      {/* Analytics Summary Bar */}
      <div className="studio-stats-bar">
        <div className="stat-card">
          <div className="stat-icon bg-white/5 text-zinc-300">
            <Film size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Tổng số video</span>
            <strong className="stat-value">{pagination.total_items || studioVideos.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-white/5 text-zinc-300">
            <CheckCircle2 size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Đã công khai</span>
            <strong className="stat-value">{publishedCount}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-white/5 text-zinc-300">
            <Video size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Bản phát lại</span>
            <strong className="stat-value">{replaysCount}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-white/5 text-zinc-300">
            <Eye size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Tổng lượt xem</span>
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
              Tất cả nội dung <span className="badge-count">{pagination.total_items || studioVideos.length}</span>
            </button>
            <button
              className={activeTab === 'published' ? 'active' : ''}
              onClick={() => setActiveTab('published')}
            >
              Đã công khai <span className="badge-count bg-emerald-500/20 text-emerald-300">{publishedCount}</span>
            </button>
            <button
              className={activeTab === 'replays' ? 'active' : ''}
              onClick={() => setActiveTab('replays')}
            >
              Bản phát lại <span className="badge-count bg-white/10 text-zinc-300">{replaysCount}</span>
            </button>
            <button
              className={activeTab === 'processing' ? 'active' : ''}
              onClick={() => setActiveTab('processing')}
            >
              Đang xử lý <span className="badge-count bg-amber-500/20 text-amber-300">{processingCount}</span>
            </button>
          </div>

          <div className="manager-controls">
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Tìm video theo tiêu đề hoặc danh mục..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="view-mode-toggle">
              <button
                className={viewMode === 'list' ? 'active' : ''}
                onClick={() => setViewMode('list')}
                title="Xem dạng danh sách"
              >
                <ListIcon size={16} />
              </button>
              <button
                className={viewMode === 'grid' ? 'active' : ''}
                onClick={() => setViewMode('grid')}
                title="Xem dạng lưới"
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
            <p className="text-gray-400">Đang tải video từ máy chủ...</p>
          </div>
        ) : loadError ? (
          <div className="empty-videos-state">
            <div className="empty-icon-wrap">
              <AlertCircle size={40} />
            </div>
            <h3>Không thể tải video của bạn</h3>
            <p>Phiên đăng nhập có thể đã hết hạn. Vui lòng đăng nhập lại rồi thử lại.</p>
            <div className="flex items-center gap-3 mt-4">
              <button className="glass-button" onClick={() => fetchVideos(page, limit, debouncedQuery)}>
                <RotateCcw size={16} /> Thử lại
              </button>
              <button className="coral-button" onClick={() => router.push('/login')}>
                Đăng nhập lại
              </button>
            </div>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="empty-videos-state">
            <div className="empty-icon-wrap">
              <Video size={40} />
            </div>
            <h3>Không tìm thấy video nào</h3>
            <p>Hãy thử điều chỉnh từ khóa tìm kiếm hoặc tải lên một video mới để bắt đầu.</p>
            <button className="coral-button mt-4" onClick={() => router.push('/upload')}>
              <Plus size={16} /> Tải lên ngay
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div className="job-list">
            {filteredVideos.map((v) => {
              const isProcessing = v.rawStatus === 'processing' || v.status === 'Processing'
              const isDeleting = deletingId === v.id
              return (
                <div className={`job-row ${isProcessing ? 'is-transcoding' : ''}`} key={v.id}>
                  <div
                    className="job-thumb"
                    role="button"
                    tabIndex={0}
                    onClick={() => router.push(`/watch/${v.id}`)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && router.push(`/watch/${v.id}`)}
                  >
                    <img src={v.image} alt={v.title} onError={swapToFallbackThumb} />
                    {v.duration && <span className="duration-tag">{v.duration}</span>}
                    <div className="thumb-hover-overlay">
                      <Play size={20} className="text-white fill-white" />
                    </div>
                  </div>

                  <div className="job-title">
                    <div className="title-row">
                      <strong
                        role="button"
                        tabIndex={0}
                        onClick={() => router.push(`/watch/${v.id}`)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && router.push(`/watch/${v.id}`)}
                      >
                        {v.title}
                      </strong>
                      <span className="category-pill">{v.category}</span>
                    </div>
                    <small className="meta-text">
                      {v.time ? `Tải lên ngày ${v.time}` : 'Tải lên gần đây'}
                    </small>
                    {v.rawStatus === 'failed' && (
                      <small className="meta-text text-rose-400">
                        Video xử lý thất bại sau 3 lần thử lại. Vui lòng tải lên lại file khác hoặc liên hệ quản trị viên nếu vấn đề tiếp diễn.
                      </small>
                    )}
                  </div>

                  <div className="status-col">
                    <StatusTag status={v.status || 'Complete'} />
                    {v.isReplay && v.rawStatus === 'complete' && v.hls_url && v.visibility !== 'public' && (
                      <span className="px-2 py-0.5 bg-white/10 text-zinc-300 border border-white/15 rounded-md text-[11.5px] font-bold">
                        Bản nháp phát lại
                      </span>
                    )}
                    {isProcessing && (
                      <span className="live-transcode-badge">
                        <span className="pulse-dot" /> Đang tự động đồng bộ
                      </span>
                    )}
                  </div>

                  <span className="job-views">
                    <Eye size={14} /> {v.views}
                  </span>

                  <div className="row-actions flex items-center gap-1.5">
                    {v.rawStatus === 'failed' && (
                      <button
                        className="px-2.5 py-1 text-xs font-bold text-white bg-coral hover:brightness-110 rounded-xl flex items-center gap-1 shadow transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => handleRetryVideo(v.id)}
                        disabled={retryingId === v.id}
                        title="Thử xử lý lại video"
                      >
                        {retryingId === v.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <RotateCcw size={13} />
                        )}
                        Thử lại
                      </button>
                    )}
                    {v.isReplay && v.rawStatus === 'complete' && v.hls_url && v.visibility !== 'public' && (
                      <button
                        className="px-2.5 py-1 text-xs font-bold text-white bg-zinc-700 hover:brightness-110 rounded-xl flex items-center gap-1 shadow transition-all shrink-0"
                        onClick={() => handlePublishReplay(v)}
                        title="Đăng bản phát lại lên VOD"
                      >
                        Đăng VOD 🚀
                      </button>
                    )}

                    <button
                      className="icon-action-btn"
                      onClick={() => handleOpenEdit(v)}
                      title="Sửa thông tin video"
                    >
                      <Pencil size={15} className="text-amber-400" />
                    </button>

                    <button
                      className="icon-action-btn"
                      onClick={() => handleDeleteVideo(v.id)}
                      disabled={isDeleting}
                      title="Xóa video"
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
                      title="Sao chép link chia sẻ"
                    >
                      {copiedId === v.id ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    </button>

                    <button
                      className="icon-action-btn"
                      onClick={() => router.push(`/watch/${v.id}`)}
                      title="Xem video"
                    >
                      <ExternalLink size={16} />
                    </button>
                  </div>

                  {/* Phones: the same actions behind a ⋮ menu (CSS swaps
                      this in for .row-actions below 640px). */}
                  <div className="row-menu">
                    <button
                      type="button"
                      className="row-menu-trigger"
                      onClick={() => setMenuOpenId(menuOpenId === v.id ? null : v.id)}
                      aria-haspopup="menu"
                      aria-expanded={menuOpenId === v.id}
                      aria-label="Tùy chọn video"
                    >
                      {isDeleting || retryingId === v.id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <EllipsisVertical size={18} />
                      )}
                    </button>
                    {menuOpenId === v.id && (
                      <div className="row-menu-list" role="menu">
                        {v.rawStatus === 'failed' && (
                          <button
                            role="menuitem"
                            disabled={retryingId === v.id}
                            onClick={() => {
                              setMenuOpenId(null)
                              handleRetryVideo(v.id)
                            }}
                          >
                            <RotateCcw size={16} className="text-orange-400" /> Thử xử lý lại
                          </button>
                        )}
                        {v.isReplay && v.rawStatus === 'complete' && v.hls_url && v.visibility !== 'public' && (
                          <button
                            role="menuitem"
                            onClick={() => {
                              setMenuOpenId(null)
                              handlePublishReplay(v)
                            }}
                          >
                            <Video size={16} className="text-zinc-400" /> Đăng lên VOD
                          </button>
                        )}
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenuOpenId(null)
                            handleOpenEdit(v)
                          }}
                        >
                          <Pencil size={16} className="text-amber-400" /> Sửa thông tin
                        </button>
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenuOpenId(null)
                            handleCopyLink(v)
                          }}
                        >
                          <Copy size={16} /> Sao chép link
                        </button>
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenuOpenId(null)
                            router.push(`/watch/${v.id}`)
                          }}
                        >
                          <ExternalLink size={16} /> Xem video
                        </button>
                        <div className="row-menu-sep" />
                        <button
                          role="menuitem"
                          className="danger"
                          disabled={isDeleting}
                          onClick={() => {
                            setMenuOpenId(null)
                            handleDeleteVideo(v.id)
                          }}
                        >
                          <Trash2 size={16} /> Xóa video
                        </button>
                      </div>
                    )}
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
                  <div
                    className="grid-thumb"
                    role="button"
                    tabIndex={0}
                    onClick={() => router.push(`/watch/${v.id}`)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && router.push(`/watch/${v.id}`)}
                  >
                    <img src={v.image} alt={v.title} onError={swapToFallbackThumb} />
                    {v.duration && <span className="duration-tag">{v.duration}</span>}
                    <div className="grid-hover-overlay">
                      <Play size={24} className="text-white fill-white" />
                    </div>
                  </div>
                  <div className="grid-card-body">
                    <div className="flex items-center justify-between mb-2">
                      <span className="category-pill">{v.category}</span>
                      <StatusTag status={v.status || 'Complete'} />
                    </div>
                    <strong
                      className="grid-title"
                      role="button"
                      tabIndex={0}
                      onClick={() => router.push(`/watch/${v.id}`)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && router.push(`/watch/${v.id}`)}
                    >
                      {v.title}
                    </strong>
                    <p className="grid-desc">{v.description}</p>
                    <div className="grid-card-foot flex items-center justify-between mt-3 pt-2 border-t border-white/5">
                      <span className="flex items-center gap-1"><Eye size={12} /> {v.views}</span>
                      <div className="flex items-center gap-1">
                        <button
                          className="p-1 hover:bg-white/10 rounded text-amber-400"
                          onClick={() => handleOpenEdit(v)}
                          title="Sửa thông tin"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="p-1 hover:bg-white/10 rounded text-rose-400"
                          onClick={() => handleDeleteVideo(v.id)}
                          disabled={isDeleting}
                          title="Xóa video"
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
            <span>Số video mỗi trang:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                setPage(1)
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10 (Mặc định)</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="pagination-info">
            Đang xem trang <strong>{pagination.current_page || page}</strong> / <strong>{pagination.total_pages || 1}</strong> ({pagination.total_items || 0} video)
          </div>

          <div className="pagination-buttons">
            <button
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            >
              <ChevronLeft size={16} /> Trước
            </button>
            <span className="page-number-indicator">
              {page} / {pagination.total_pages || 1}
            </span>
            <button
              className="page-btn"
              disabled={page >= (pagination.total_pages || 1)}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Sau <ChevronRight size={16} />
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
                <Pencil size={18} className="text-amber-400" /> Sửa thông tin video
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
                <label className="block text-xs font-semibold text-gray-400 mb-1">Tiêu đề</label>
                <input
                  type="text"
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Mô tả</label>
                <textarea
                  rows={3}
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Danh mục</label>
                  <select
                    className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                  >
                    <option value="Gaming">Trò chơi</option>
                    <option value="Music">Âm nhạc</option>
                    <option value="Science">Khoa học</option>
                    <option value="Travel">Du lịch</option>
                    <option value="Film">Phim</option>
                    <option value="Lifestyle">Phong cách sống</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Quyền riêng tư</label>
                  <select
                    className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    value={editVisibility}
                    onChange={(e) => setEditVisibility(e.target.value)}
                  >
                    <option value="public">Công khai</option>
                    <option value="private">Riêng tư</option>
                    <option value="unlisted">Không công khai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">URL ảnh bìa</label>
                <input
                  type="text"
                  className="w-full bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  value={editThumbnail}
                  onChange={(e) => setEditThumbnail(e.target.value)}
                />
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <label className="block text-xs font-semibold text-gray-400">
                  Phụ đề song ngữ (WebVTT) — dán phụ đề tiếng Anh (bắt buộc) và tiếng Việt (tùy chọn, cùng số lượng/thứ tự dòng)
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
                  Lưu phụ đề
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={() => setEditingVideo(null)}
                className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-xl hover:bg-white/5"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={saving}
                className="coral-button px-5 py-2 text-sm flex items-center gap-2"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

