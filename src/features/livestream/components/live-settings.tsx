'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  ShieldCheck,
  Radio,
  Tv,
  Key,
  Sliders,
  RefreshCw,
  Check,
  ExternalLink,
  Share2,
  Activity,
  Signal,
  Loader2
} from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { livestreamApi, StreamKeyResponse } from '@/src/lib/api/livestream'
import { authApi } from '@/src/lib/api/auth'
import { config } from '@/src/lib/config'
import { useToast } from '@/src/components/common/toast-provider'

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

  const [isLive, setIsLive] = useState(false)
  const [startedAt, setStartedAt] = useState<string | undefined>(undefined)
  const [viewersCount, setViewersCount] = useState(0)
  const [streamKeyLoading, setStreamKeyLoading] = useState(true)
  const [resettingKey, setResettingKey] = useState(false)
  const [saving, setSaving] = useState(false)

  // Fetch logged in user profile to build the viewer playback link.
  useEffect(() => {
    authApi
      .getProfile()
      .then((user) => {
        if (user && user.id) setStreamId(user.id)
      })
      .catch(() => {})
  }, [])

  const applyKeyResponse = useCallback((res: StreamKeyResponse) => {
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

  const handleSaveSettings = async () => {
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề buổi live trước khi lưu.')
      return
    }
    setSaving(true)
    try {
      await livestreamApi.updateStreamInfo({ title: title.trim(), category })
      toast.success('Đã lưu thông tin buổi live.')
    } catch (err) {
      console.error('Failed to save stream info:', err)
      toast.error('Không thể lưu thông tin buổi live. Vui lòng thử lại.')
    } finally {
      setSaving(false)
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
            <span className="eyebrow-badge">
              <Radio size={12} className="animate-pulse text-primary" /> STUDIO STREAMER
            </span>
            {isLive ? (
              <span className="status-badge badge-complete">
                <i className="pulse-dot" /> ĐANG PHÁT TRỰC TIẾP
              </span>
            ) : (
              <span className="status-badge badge-pending">
                <Activity size={12} /> CHƯA NHẬN LUỒNG
              </span>
            )}
          </div>
          <h1>Thiết lập Stream</h1>
          <p>Cấu hình encoder (OBS Studio) và quản lý thông tin buổi live. Trạng thái bên dưới phản ánh đúng những gì hệ thống đang nhận được.</p>
        </div>
      </div>

      {/* Stepper Bar */}
      <div className="upload-stepper-bar">
        <div className={`step-item ${isLive ? 'completed' : 'active'}`}>
          <div className="step-number">
            <Tv size={14} />
          </div>
          <span>1. Thiết lập Encoder</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'completed' : 'active'}`}>
          <div className="step-number">
            <Key size={14} />
          </div>
          <span>2. Server & Key</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'completed' : 'active'}`}>
          <div className="step-number">
            <Sliders size={14} />
          </div>
          <span>3. Thông tin buổi phát</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'active' : ''}`}>
          <div className="step-number">
            <Radio size={14} />
          </div>
          <span>4. Đang phát trực tiếp</span>
        </div>
      </div>

      {/* Main Studio Grid Layout */}
      <div className="live-layout">
        {/* Main Left Column */}
        <div className="live-main-col">
          {/* Connection Details Section */}
          <section className="studio-panel">
            <SectionTitle
              eyebrow="Thông tin kết nối"
              title="Thiết lập stream & cấu hình RTMP"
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
            <SectionTitle eyebrow="Thông tin bổ sung" title="Thông tin buổi live" />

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

              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="page-btn" onClick={handleSaveSettings} disabled={saving}>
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

          {/* Broadcast Status Card — no fake "Start streaming" button here:
              this system's livestream lifecycle starts from OBS -> RTMP ->
              SRS -> webhook, not a button on this page. */}
          <div className="side-card">
            <div className="card-header">
              <Signal size={18} className="text-primary" />
              <span>Trạng thái phát</span>
            </div>

            <p className="text-xs text-muted-foreground">
              {isLive
                ? 'Hệ thống đang nhận luồng từ OBS và phát trực tiếp tới người xem.'
                : 'Mở OBS Studio, dán Server URL + Stream Key bên trên, rồi bấm Start Streaming trong OBS — trạng thái ở đây sẽ tự cập nhật khi hệ thống nhận được luồng.'}
            </p>

            <button
              className="outline-small justify-center w-full"
              onClick={() => copyToClipboard(`${serverUrl}/${streamKey}`, 'all')}
              disabled={!streamKey}
            >
              <Share2 size={14} />
              <span>{copied === 'all' ? 'Đã sao chép URI RTMP đầy đủ!' : 'Sao chép URI RTMP kết hợp'}</span>
            </button>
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
    </div>
  )
}
