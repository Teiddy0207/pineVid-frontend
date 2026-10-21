'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Copy,
  ShieldCheck,
  Tv,
  RefreshCw,
  Check,
  ExternalLink,
  Share2,
  Signal,
  Loader2,
  StopCircle,
  MessageSquare,
  Film,
  Heart,
  Users,
  Clock,
} from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { livestreamApi, StreamKeyResponse, LiveSession, ChatMessageResponse as LiveChatMsg } from '@/src/lib/api/livestream'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { getCroppedImg } from '@/src/lib/utils/crop-image'
import { config } from '@/src/lib/config'
import { useToast } from '@/src/components/common/toast-provider'

const THUMB_OUTPUT_WIDTH = 1280
const THUMB_MAX_BYTES = 10 * 1024 * 1024

// Centered 16:9 crop of an image's natural size, so a cover needs no cropper UI.
function centered16x9(width: number, height: number) {
  const targetHeight = Math.min(height, Math.round((width * 9) / 16))
  const targetWidth = Math.round((targetHeight * 16) / 9)
  return {
    x: Math.round((width - targetWidth) / 2),
    y: Math.round((height - targetHeight) / 2),
    width: targetWidth,
    height: targetHeight,
  }
}

const CATEGORIES = ['Gaming', 'Music', 'Science', 'Travel', 'Film', 'Lifestyle']

const CATEGORY_LABELS: Record<string, string> = {
  Gaming: 'Trò chơi',
  Music: 'Âm nhạc',
  Science: 'Khoa học',
  Travel: 'Du lịch',
  Film: 'Phim',
  Lifestyle: 'Phong cách sống',
}

export function LiveSettings() {
  const router = useRouter()
  const toast = useToast()
  const [serverUrl, setServerUrl] = useState(config.rtmpServerUrl)
  const [streamKey, setStreamKey] = useState('')
  const [streamId, setStreamId] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [uploadingThumb, setUploadingThumb] = useState(false)

  const [isLive, setIsLive] = useState(false)
  const [startedAt, setStartedAt] = useState<string | undefined>(undefined)
  const [viewersCount, setViewersCount] = useState(0)
  const [streamKeyLoading, setStreamKeyLoading] = useState(true)
  const [resettingKey, setResettingKey] = useState(false)
  const [saving, setSaving] = useState(false)
  const [endingStream, setEndingStream] = useState(false)
  const [sessions, setSessions] = useState<LiveSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [sessionChat, setSessionChat] = useState<LiveChatMsg[]>([])
  const [chatLoading, setChatLoading] = useState(false)

  // quiet = background refresh (no spinner) while the stats tick up.
  const loadSessions = useCallback(async (lsId: string, quiet = false) => {
    if (!quiet) setSessionsLoading(true)
    try {
      const res = await livestreamApi.listSessions(lsId)
      setSessions(res.data)
    } catch {
      // best-effort
    } finally {
      if (!quiet) setSessionsLoading(false)
    }
  }, [])

  const applyKeyResponse = useCallback((res: StreamKeyResponse) => {
    // The channel ID (not the user ID) is what the public room, chat and
    // session history are keyed by.
    if (res.livestream_id) setStreamId(res.livestream_id)
    // The build-time NEXT_PUBLIC_RTMP_SERVER_URL is the address of this
    // deployment's SRS; the backend's server_url is a fixed placeholder.
    setServerUrl(config.rtmpServerUrl || res.server_url)
    setStreamKey(res.stream_key)
    setIsLive(!!res.is_live)
    setStartedAt(res.started_at)
    setViewersCount(res.viewers_count || 0)
  }, [])

  const fetchStreamKey = useCallback(() => {
    return livestreamApi
      .getStreamKey()
      .then(applyKeyResponse)
      .catch((err) => {
        console.error('Failed to fetch stream key:', err)
        toast.error('Không thể tải thông tin stream key. Vui lòng tải lại trang.')
      })
  }, [applyKeyResponse, toast])

  useEffect(() => {
    setStreamKeyLoading(true)
    fetchStreamKey().finally(() => setStreamKeyLoading(false))

    // Poll the real live status while the streamer has this page open, so
    // it reflects OBS actually connecting through SRS without a refresh.
    const interval = setInterval(() => {
      livestreamApi.getStreamKey().then(applyKeyResponse).catch(() => {})
    }, 10000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Session history: load once the channel ID is known, then keep the live
  // session's hearts / chat totals fresh (live-agg updates them every ~2 s).
  useEffect(() => {
    if (!streamId) return
    loadSessions(streamId)
  }, [streamId, loadSessions])

  useEffect(() => {
    if (!streamId || !isLive) return
    const interval = setInterval(() => loadSessions(streamId, true), 5000)
    return () => clearInterval(interval)
  }, [streamId, isLive, loadSessions])

  const publicWatchUrl =
    typeof window !== 'undefined' && streamId
      ? `${window.location.origin}/live/${streamId}`
      : streamId
      ? `/live/${streamId}`
      : ''

  const copyToClipboard = (text: string, fieldName: string) => {
    if (typeof window !== 'undefined' && navigator.clipboard && text) {
      navigator.clipboard.writeText(text)
      setCopied(fieldName)
      setTimeout(() => setCopied(null), 2500)
    }
  }

  const handleResetKey = async () => {
    if (
      !confirm(
        'Bạn có chắc chắn muốn đặt lại stream key không? Stream key hiện tại sẽ bị vô hiệu hóa ngay lập tức.'
      )
    ) {
      return
    }
    setResettingKey(true)
    try {
      const res = await livestreamApi.resetStreamKey()
      applyKeyResponse(res)
      toast.success('Đã tạo stream key mới.')
    } catch (err) {
      console.error('Failed to reset stream key:', err)
      toast.error('Không thể reset stream key. Key hiện tại vẫn còn hiệu lực.')
    } finally {
      setResettingKey(false)
    }
  }

  const handleThumbnailPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn một file ảnh.')
      return
    }
    if (file.size > THUMB_MAX_BYTES) {
      toast.error('Ảnh quá lớn (tối đa 10MB).')
      return
    }

    setUploadingThumb(true)
    const localUrl = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('Không đọc được ảnh'))
        el.src = localUrl
      })
      const cropped = await getCroppedImg(
        localUrl,
        centered16x9(img.naturalWidth, img.naturalHeight),
        'live-cover.jpg',
        THUMB_OUTPUT_WIDTH
      )
      setThumbnailUrl(await uploadImageToMinIO(cropped))
      toast.success('Đã tải ảnh bìa lên. Bấm "Lưu thông tin" để áp dụng.')
    } catch (err) {
      console.error('Failed to upload live thumbnail:', err)
      toast.error('Không thể tải ảnh bìa lên. Vui lòng thử lại.')
    } finally {
      URL.revokeObjectURL(localUrl)
      setUploadingThumb(false)
    }
  }

  const handleSaveSettings = async () => {
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề buổi live trước khi lưu.')
      return
    }
    setSaving(true)
    try {
      await livestreamApi.updateStreamInfo({
        title: title.trim(),
        category,
        ...(thumbnailUrl ? { thumbnail_url: thumbnailUrl } : {}),
      })
      toast.success('Đã lưu thông tin buổi live.')
    } catch (err) {
      console.error('Failed to save stream info:', err)
      toast.error('Không thể lưu thông tin buổi live. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  const handleEndStream = async () => {
    if (!confirm('Kết thúc buổi live ngay bây giờ? Hành động này không thể hoàn tác.')) return
    setEndingStream(true)
    try {
      await livestreamApi.endStream()
      setIsLive(false)
      setStartedAt(undefined)
      setViewersCount(0)
      toast.success('Đã kết thúc buổi live. Bản replay sẽ xuất hiện trong Studio sau vài phút.')
      // Reload sessions after ending
      if (streamId) loadSessions(streamId)
    } catch (err) {
      console.error('Failed to end stream:', err)
      toast.error('Không thể kết thúc buổi live. Vui lòng thử lại.')
    } finally {
      setEndingStream(false)
    }
  }

  const loadSessionChat = async (sessionId: string) => {
    setSelectedSessionId(sessionId)
    setChatLoading(true)
    try {
      const res = await livestreamApi.getSessionChatHistory(sessionId)
      setSessionChat(res.data)
    } catch {
      setSessionChat([])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="content-view studio-videos-page live-settings-page">
      {/* Header Bar */}
      <div className="page-intro">
        <div>
          <button className="back-link mb-3" onClick={() => router.push('/dashboard')}>
            <ChevronLeft size={16} /> Quay lại Bảng điều khiển Studio
          </button>
          <div className="flex items-center gap-2 mb-1">
            {isLive ? (
              <span className="status-badge badge-complete">
                <i className="pulse-dot" /> Đang phát trực tiếp
              </span>
            ) : (
              <span className="status-badge badge-pending">
                Chưa nhận luồng
              </span>
            )}
          </div>
          <h1>Phát trực tiếp</h1>
          <p>Kết nối OBS Studio và quản lý thông tin buổi live.</p>
        </div>
      </div>

      {/* Main Studio Grid Layout */}
      <div className="live-layout">
        {/* Main Left Column */}
        <div className="live-main-col">
          {/* Connection Details Section */}
          <section className="studio-panel">
            <SectionTitle
              title="Kết nối OBS"
              action={streamKeyLoading ? 'Đang tải...' : 'Làm mới'}
              onActionClick={() => {
                setStreamKeyLoading(true)
                fetchStreamKey().finally(() => setStreamKeyLoading(false))
              }}
            />
            <p className="meta-text mb-4">
              Sao chép các thông số server này vào OBS Studio, Streamlabs hoặc vMix để kết nối buổi phát của bạn.
            </p>

            {/* Server URL Field */}
            <div className="copy-field">
              <label>
                <span>Server URL (RTMP)</span>
                <span className="text-xs text-muted-foreground">Cổng: 1935 (Mặc định)</span>
              </label>
              <div className="copy-field-box">
                <code>{serverUrl}</code>
                <button
                  className={`copy-btn ${copied === 'url' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(serverUrl, 'url')}
                >
                  {copied === 'url' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'url' ? 'Đã sao chép!' : 'Sao chép'}</span>
                </button>
              </div>
            </div>

            {/* Stream Key Field */}
            <div className="copy-field">
              <label>
                <span>Stream Key</span>
                <button className="show-key-btn" onClick={() => setShowKey(!showKey)}>
                  {showKey ? 'Ẩn key' : 'Hiện key'}
                </button>
              </label>
              <div className="copy-field-box">
                <code>
                  {streamKeyLoading
                    ? 'Đang tải...'
                    : showKey
                    ? streamKey
                    : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  className={`copy-btn ${copied === 'key' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(streamKey, 'key')}
                  disabled={!streamKey}
                >
                  {copied === 'key' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'key' ? 'Đã sao chép!' : 'Sao chép'}</span>
                </button>
                <button
                  className="icon-action-btn ml-1"
                  title="Đặt lại stream key"
                  onClick={handleResetKey}
                  disabled={resettingKey || streamKeyLoading}
                >
                  <RefreshCw size={14} className={resettingKey ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* Public Watch Link */}
            <div className="copy-field">
              <label>
                <span>URL phát cho người xem</span>
                <span className="text-xs text-primary font-semibold">Link công khai</span>
              </label>
              <div className="copy-field-box">
                <code>{publicWatchUrl || 'Đang tải...'}</code>
                <button
                  className={`copy-btn ${copied === 'link' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(publicWatchUrl, 'link')}
                  disabled={!publicWatchUrl}
                >
                  {copied === 'link' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'link' ? 'Đã sao chép!' : 'Sao chép'}</span>
                </button>
                <button
                  className="icon-action-btn ml-1"
                  title="Mở trang xem trực tiếp"
                  onClick={() => streamId && router.push(`/live/${streamId}`)}
                  disabled={!streamId}
                >
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>

            {/* Security Warning Box */}
            <div className="obs-note">
              <ShieldCheck size={20} className="flex-shrink-0 mt-0.5" />
              <div className="obs-note-content">
                <strong>Giữ stream key an toàn và bí mật</strong>
                <small>
                  Bất kỳ ai có key này đều có thể phát trực tiếp lên kênh của bạn. Không bao giờ chia sẻ key trong lúc đang phát.
                </small>
              </div>
            </div>
          </section>

          {/* Stream Metadata Section */}
          <section className="studio-panel">
            <SectionTitle title="Thông tin buổi live" />

            <div className="upload-form-fields">
              <div className="field">
                <span>
                  Tiêu đề buổi live <i className="required-star">*</i>
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nhập tiêu đề buổi live..."
                  maxLength={100}
                />
                <span className="text-xs text-muted-foreground self-end font-normal">
                  {title.length}/100
                </span>
              </div>

              <div className="field">
                <span>Danh mục</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c] || c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <span>Ảnh bìa buổi live</span>
                <label className="relative block aspect-video w-full max-w-md cursor-pointer overflow-hidden rounded-xl border border-dashed border-white/20 bg-zinc-900 hover:border-coral transition-colors">
                  {thumbnailUrl ? (
                    <img src={thumbnailUrl} alt="Ảnh bìa buổi live" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-zinc-400">
                      Bấm để chọn ảnh (tự cắt tỉ lệ 16:9)
                    </span>
                  )}
                  {uploadingThumb && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/60">
                      <Loader2 size={20} className="animate-spin text-white" />
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbnailPick}
                    disabled={uploadingThumb}
                  />
                </label>
                <span className="text-xs text-muted-foreground font-normal">
                  Hiện ở danh sách trực tiếp và dùng làm ảnh bìa cho bản replay.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="page-btn" onClick={handleSaveSettings} disabled={saving || uploadingThumb}>
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  <span>{saving ? 'Đang lưu...' : 'Lưu thông tin'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar Right Column */}
        <div className="live-side-col">
          {/* Real-time Signal Status Box — reflects the actual is_live/viewers_count from the backend, not a simulation */}
          <div className="signal-monitor-card">
            {isLive ? (
              <div className="flex flex-col items-center">
                <div className="live-badge mb-2">
                  <i /> ĐANG PHÁT TRỰC TIẾP
                </div>
                <strong className="text-white">Đang nhận luồng</strong>
                <p className="text-xs text-green-400 font-semibold mt-1">
                  {viewersCount} người đang xem
                  {startedAt ? ` · bắt đầu lúc ${new Date(startedAt).toLocaleTimeString()}` : ''}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="signal-radar">
                  <Tv size={24} />
                  <i />
                </div>
                <strong>Chưa nhận luồng</strong>
                <p>Mở OBS Studio và bấm &quot;Start Streaming&quot; để bắt đầu.</p>
              </div>
            )}
          </div>

          {/* Broadcast Status Card */}
          <div className="side-card">
            <div className="card-header">
              <Signal size={18} className="text-primary" />
              <span>Trạng thái phát</span>
            </div>

            <p className="text-xs text-muted-foreground">
              {isLive
                ? 'Hệ thống đang nhận luồng từ OBS và phát trực tiếp tới người xem.'
                : 'Trạng thái sẽ tự cập nhật khi hệ thống nhận được luồng từ OBS.'}
            </p>

            <button
              className="outline-small justify-center w-full"
              onClick={() => copyToClipboard(`${serverUrl}/${streamKey}`, 'all')}
              disabled={!streamKey}
            >
              <Share2 size={14} />
              <span>{copied === 'all' ? 'Đã sao chép' : 'Sao chép URL + key'}</span>
            </button>

            {/* End Stream button — only shown when actually live */}
            {isLive && (
              <button
                className="page-btn w-full justify-center mt-2"
                style={{ background: '#c0392b', borderColor: 'transparent' }}
                onClick={handleEndStream}
                disabled={endingStream}
              >
                {endingStream
                  ? <Loader2 size={14} className="animate-spin" />
                  : <StopCircle size={14} />}
                <span>{endingStream ? 'Đang kết thúc...' : 'Kết thúc stream'}</span>
              </button>
            )}
          </div>

          {/* OBS Studio Helper Guide Card */}
          <div className="obs-guide-card">
            <div className="obs-header">
              <span className="obs-logo-pill">OBS</span>
              <div>
                <h3 className="text-sm font-bold text-white">Hướng dẫn OBS Studio</h3>
                <p className="text-xs text-muted-foreground">4 bước nhanh để kết nối</p>
              </div>
            </div>

            <div className="obs-steps-list">
              <div className="obs-step-item">
                <span className="obs-step-num">1</span>
                <span>Mở <strong>OBS Studio</strong> &gt; vào <strong>Settings</strong> &gt; <strong>Stream</strong>.</span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">2</span>
                <span>Chọn <strong>Service: Custom...</strong></span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">3</span>
                <span>Dán <strong>Server URL</strong> và <strong>Stream Key</strong> ở trên vào.</span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">4</span>
                <span>Bấm <strong>Start Streaming</strong> trong OBS!</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Past Sessions Section ── */}
      <section className="studio-panel" style={{ marginTop: '2rem' }}>
        <div className="flex items-center justify-between mb-4">
          <h2>Lịch sử buổi phát</h2>
          <button
            className="outline-small"
            onClick={() => streamId && loadSessions(streamId)}
            disabled={sessionsLoading || !streamId}
          >
            <RefreshCw size={13} className={sessionsLoading ? 'animate-spin' : ''} />
            <span>{sessionsLoading ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>

        {sessionsLoading && sessions.length === 0 ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-6">
            <Loader2 size={16} className="animate-spin" /> Đang tải danh sách buổi...
          </div>
        ) : sessions.length === 0 ? (
          <div className="meta-text py-6 text-center">
            Chưa có buổi phát nào được ghi lại. Buổi tiếp theo sẽ xuất hiện ở đây sau khi kết thúc.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {sessions.map((sess) => {
              const start = new Date(sess.started_at)
              const end = sess.ended_at ? new Date(sess.ended_at) : null
              const secs = sess.duration_secs ?? (end ? Math.round((end.getTime() - start.getTime()) / 1000) : null)
              const durationLabel = secs == null
                ? 'Đang phát'
                : secs < 60
                ? `${secs}s`
                : `${Math.floor(secs / 3600) > 0 ? Math.floor(secs / 3600) + 'h ' : ''}${Math.floor((secs % 3600) / 60)}m`
              const isSelected = selectedSessionId === sess.id
              return (
                <div
                  key={sess.id}
                  style={{
                    background: isSelected ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)',
                    border: isSelected ? '1px solid rgba(var(--color-primary-rgb),0.5)' : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    padding: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    {/* Thumbnail */}
                    {sess.thumbnail_url ? (
                      <img
                        src={sess.thumbnail_url}
                        alt={sess.title}
                        style={{ width: 100, height: 56, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                      />
                    ) : (
                      <div style={{ width: 100, height: 56, background: 'rgba(255,255,255,0.06)', borderRadius: 8, flexShrink: 0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <Tv size={20} style={{ opacity: 0.3 }} />
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-center gap-2 mb-1 min-w-0">
                        <span className="font-semibold text-sm text-white truncate">
                          {sess.title || '(Không có tiêu đề)'}
                        </span>
                        {!end && (
                          <span className="status-badge badge-complete shrink-0">
                            <i className="pulse-dot" /> Đang phát
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>{start.toLocaleDateString('vi-VN')} {start.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> {durationLabel}</span>
                        <span>{sess.category}</span>
                      </div>
                      <div className="session-stats">
                        <span title="Lượt thả tim">
                          <Heart size={13} className="text-coral" />
                          <b>{(sess.hearts || 0).toLocaleString('vi-VN')}</b> tim
                        </span>
                        <span title="Tin nhắn chat">
                          <MessageSquare size={13} />
                          <b>{(sess.chat_messages || 0).toLocaleString('vi-VN')}</b> tin nhắn
                        </span>
                        <span title="Số người đã chat">
                          <Users size={13} />
                          <b>{(sess.unique_chatters || 0).toLocaleString('vi-VN')}</b> người chat
                        </span>
                      </div>
                    </div>
                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button
                        className="outline-small"
                        title="Xem chat của buổi này"
                        onClick={() => loadSessionChat(sess.id)}
                      >
                        <MessageSquare size={13} />
                        <span>Chat</span>
                      </button>
                      {sess.replay_video_id && (
                        <button
                          className="page-btn"
                          onClick={() => router.push(`/watch/${sess.replay_video_id}`)}
                          title="Xem replay video"
                        >
                          <Film size={13} />
                          <span>Replay</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded chat panel */}
                  {isSelected && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--color-muted-foreground)', marginBottom: '0.5rem', display:'flex', alignItems:'center', gap:'0.4rem' }}>
                        <MessageSquare size={12} /> Chat của buổi này
                      </div>
                      {chatLoading ? (
                        <div className="flex items-center gap-2 text-muted-foreground text-xs">
                          <Loader2 size={13} className="animate-spin" /> Đang tải chat...
                        </div>
                      ) : sessionChat.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Không có tin nhắn chat nào trong buổi này.</p>
                      ) : (
                        <div style={{ maxHeight: 260, overflowY: 'auto', display:'flex', flexDirection:'column', gap:'0.4rem' }}>
                          {sessionChat.map((msg, i) => (
                            <div key={i} style={{ display:'flex', gap:'0.5rem', fontSize:'0.8rem' }}>
                              <span style={{ color:'var(--color-primary)', fontWeight:600, flexShrink:0 }}>
                                {msg.user.name}</span>
                              <span style={{ color:'rgba(255,255,255,0.7)' }}>{msg.text}</span>
                              <span style={{ color:'var(--color-muted-foreground)', marginLeft:'auto', flexShrink:0, fontSize:'0.7rem' }}>{msg.created_at}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
