'use client'

import React, { useState, useEffect } from 'react'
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
  Eye,
  Globe,
  RefreshCw,
  Zap,
  Check,
  ExternalLink,
  Share2,
  MessageSquare,
  Activity,
  Wifi,
  Layers,
  Lock,
  EyeOff
} from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { livestreamApi } from '@/src/lib/api/livestream'
import { authApi } from '@/src/lib/api/auth'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { config } from '@/src/lib/config'

export function LiveSettings() {
  const router = useRouter()
  const thumbnailFileRef = React.useRef<HTMLInputElement>(null)
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [serverUrl, setServerUrl] = useState(config.rtmpServerUrl)
  const [streamKey, setStreamKey] = useState('sk_live_8h2k_92md_71px')
  const [streamId, setStreamId] = useState('1')
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [title, setTitle] = useState('Building PipeVid Real-time Streaming & Architecture')
  const [description, setDescription] = useState(
    'Join our live stream where we demonstrate RTMP ingestion, video transcoding microservices, and high-concurrency event handling.'
  )
  const [category, setCategory] = useState('Technology')
  const [visibility, setVisibility] = useState('Public')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [latencyMode, setLatencyMode] = useState('Low Latency')
  const [enableChat, setEnableChat] = useState(true)
  const [saveVod, setSaveVod] = useState(true)
  const [publicWatchUrl, setPublicWatchUrl] = useState('/live/1')

  const [isLive, setIsLive] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [streamKeyLoading, setStreamKeyLoading] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)

  // Fetch logged in user profile to get streamId
  useEffect(() => {
    authApi
      .getProfile()
      .then((user) => {
        if (user && user.id) {
          setStreamId(user.id)
        }
      })
      .catch(() => {
        // Fallback to default demo stream id '1'
      })
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPublicWatchUrl(`${window.location.origin}/live/${streamId}`)
    } else {
      setPublicWatchUrl(`/live/${streamId}`)
    }
  }, [streamId])

  // Fetch backend stream key if available
  useEffect(() => {
    setStreamKeyLoading(true)
    livestreamApi
      .getStreamKey()
      .then((res) => {
        if (res && res.stream_key) {
          if (res.server_url) setServerUrl(res.server_url)
          setStreamKey(res.stream_key)
        }
      })
      .catch(() => {
        // Fallback to default mock key
      })
      .finally(() => {
        setStreamKeyLoading(false)
      })
  }, [])

  const copyToClipboard = (text: string, fieldName: string) => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text)
      setCopied(fieldName)
      setTimeout(() => setCopied(null), 2500)
    }
  }

  const handleResetKey = async () => {
    if (
      confirm(
        'Are you sure you want to reset your stream key? Your current stream key will be invalidated immediately.'
      )
    ) {
      setStreamKeyLoading(true)
      try {
        const res = await livestreamApi.resetStreamKey()
        if (res && res.stream_key) {
          setStreamKey(res.stream_key)
          if (res.server_url) setServerUrl(res.server_url)
        } else {
          setStreamKey(`sk_live_${Math.random().toString(36).substring(2, 10)}`)
        }
      } catch {
        setStreamKey(`sk_live_${Math.random().toString(36).substring(2, 10)}`)
      } finally {
        setStreamKeyLoading(false)
      }
    }
  }

  const handleToggleStream = () => {
    if (!isLive) {
      setIsConnecting(true)
      setTimeout(() => {
        setIsConnecting(false)
        setIsLive(true)
      }, 1500)
    } else {
      setIsLive(false)
    }
  }

  const handleSaveSettings = () => {
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2500)
  }

  return (
    <div className="content-view studio-videos-page live-settings-page">
      {/* Header Bar */}
      <div className="page-intro">
        <div>
          <button className="back-link mb-3" onClick={() => router.push('/dashboard')}>
            <ChevronLeft size={16} /> Back to Studio Dashboard
          </button>
          <div className="flex items-center gap-2 mb-1">
            <span className="eyebrow-badge">
              <Radio size={12} className="animate-pulse text-primary" /> STREAMER STUDIO
            </span>
            {isLive ? (
              <span className="status-badge badge-complete">
                <i className="pulse-dot" /> BROADCASTING LIVE
              </span>
            ) : isConnecting ? (
              <span className="status-badge badge-processing">
                <i className="badge-pulse-dot" /> CONNECTING ENCODER...
              </span>
            ) : (
              <span className="status-badge badge-pending">
                <Activity size={12} /> READY TO CONNECT
              </span>
            )}
          </div>
          <h1>Stream Setup & Go Live</h1>
          <p>Configure your encoder, manage stream details, and start broadcasting to your audience.</p>
        </div>
      </div>

      {/* Stepper Bar */}
      <div className="upload-stepper-bar">
        <div className={`step-item ${isLive || isConnecting ? 'completed' : 'active'}`}>
          <div className="step-number">
            <Tv size={14} />
          </div>
          <span>1. Encoder Setup</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'completed' : 'active'}`}>
          <div className="step-number">
            <Key size={14} />
          </div>
          <span>2. Server & Key</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'active' : ''}`}>
          <div className="step-number">
            <Sliders size={14} />
          </div>
          <span>3. Broadcast Details</span>
        </div>
        <ChevronRight size={14} className="step-arrow" />
        <div className={`step-item ${isLive ? 'completed' : ''}`}>
          <div className="step-number">
            <Radio size={14} />
          </div>
          <span>4. Live Airing</span>
        </div>
      </div>

      {/* Main Studio Grid Layout */}
      <div className="live-layout">
        {/* Main Left Column */}
        <div className="live-main-col">
          {/* Connection Details Section */}
          <section className="studio-panel">
            <SectionTitle
              eyebrow="Connection Credentials"
              title="Stream setup & RTMP configuration"
              action={streamKeyLoading ? 'Loading key...' : 'Refresh'}
              onActionClick={() => {
                setStreamKeyLoading(true)
                setTimeout(() => setStreamKeyLoading(false), 500)
              }}
            />
            <p className="meta-text mb-4">
              Copy these server parameters into OBS Studio, Streamlabs, or vMix to connect your broadcast.
            </p>

            {/* Server URL Field */}
            <div className="copy-field">
              <label>
                <span>Server URL (RTMP)</span>
                <span className="text-xs text-muted-foreground">Port: 1935 (Default)</span>
              </label>
              <div className="copy-field-box">
                <code>{serverUrl}</code>
                <button
                  className={`copy-btn ${copied === 'url' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(serverUrl, 'url')}
                >
                  {copied === 'url' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'url' ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Stream Key Field */}
            <div className="copy-field">
              <label>
                <span>Stream Key</span>
                <button
                  className="show-key-btn"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? 'Hide key' : 'Show key'}
                </button>
              </label>
              <div className="copy-field-box">
                <code>
                  {showKey ? streamKey : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  className={`copy-btn ${copied === 'key' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(streamKey, 'key')}
                >
                  {copied === 'key' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'key' ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  className="icon-action-btn ml-1"
                  title="Reset stream key"
                  onClick={handleResetKey}
                  disabled={streamKeyLoading}
                >
                  <RefreshCw size={14} className={streamKeyLoading ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* Public Watch Link */}
            <div className="copy-field">
              <label>
                <span>Viewer Playback URL</span>
                <span className="text-xs text-primary font-semibold">Public Link</span>
              </label>
              <div className="copy-field-box">
                <code>{publicWatchUrl}</code>
                <button
                  className={`copy-btn ${copied === 'link' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(publicWatchUrl, 'link')}
                >
                  {copied === 'link' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied === 'link' ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  className="icon-action-btn ml-1"
                  title="Open live preview page"
                  onClick={() => router.push(`/live/${streamId}`)}
                >
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>

            {/* Security Warning Box */}
            <div className="obs-note">
              <ShieldCheck size={20} className="flex-shrink-0 mt-0.5" />
              <div className="obs-note-content">
                <strong>Keep your stream key secure and private</strong>
                <small>
                  Anyone with this key can broadcast directly to your stream channel. Never share your key during a stream.
                </small>
              </div>
            </div>
          </section>

          {/* Stream Metadata Section */}
          <section className="studio-panel">
            <SectionTitle eyebrow="Metadata & Info" title="Stream Information" />

            <div className="upload-form-fields">
              <div className="field">
                <span>
                  Stream Title <i className="required-star">*</i>
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter stream title..."
                  maxLength={100}
                />
                <span className="text-xs text-muted-foreground self-end font-normal">
                  {title.length}/100
                </span>
              </div>

              <div className="field">
                <div className="flex items-center justify-between mb-1">
                  <span>Stream Cover / Thumbnail Image (Ảnh bìa Livestream)</span>
                  <input
                    type="file"
                    ref={thumbnailFileRef}
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      if (e.target.files && e.target.files[0]) {
                        setUploadingThumb(true)
                        try {
                          const url = await uploadImageToMinIO(e.target.files[0])
                          setThumbnailUrl(url)
                        } catch (err) {
                          console.error(err)
                        } finally {
                          setUploadingThumb(false)
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => thumbnailFileRef.current?.click()}
                    disabled={uploadingThumb}
                    className="text-xs text-coral hover:underline font-semibold flex items-center gap-1"
                  >
                    {uploadingThumb ? 'Đang tải lên MinIO...' : '📁 Tải ảnh từ máy tính lên MinIO S3'}
                  </button>
                </div>
                <input
                  type="text"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="http://localhost:9000/raw-videos/... hoặc chọn file từ máy tính"
                />
                {thumbnailUrl && (
                  <div className="mt-2 w-36 h-24 rounded-xl overflow-hidden border border-white/10 relative shadow-md">
                    <img src={thumbnailUrl} alt="Stream Thumbnail Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="field">
                  <span>Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="Technology">Technology & Coding</option>
                    <option value="Gaming">Gaming & Esports</option>
                    <option value="Creative">Creative & Design</option>
                    <option value="Music">Music & Performance</option>
                    <option value="Education">Education & Tutorials</option>
                    <option value="Entertainment">Entertainment & Vlogs</option>
                  </select>
                </div>

                <div className="field">
                  <span>Visibility</span>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value)}
                  >
                    <option value="Public">Public (Anyone can watch)</option>
                    <option value="Unlisted">Unlisted (Link access only)</option>
                    <option value="Private">Private (Streamer only)</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <span>Description</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your stream broadcast..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="field">
                  <span>Latency Mode</span>
                  <select
                    value={latencyMode}
                    onChange={(e) => setLatencyMode(e.target.value)}
                  >
                    <option value="Ultra Low Latency">Ultra Low Latency (Fast real-time chat)</option>
                    <option value="Low Latency">Low Latency (Balanced performance)</option>
                    <option value="Normal Latency">Normal Latency (Highest stability)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-3 pt-6">
                  <label className="check-field">
                    <input
                      type="checkbox"
                      checked={enableChat}
                      onChange={(e) => setEnableChat(e.target.checked)}
                    />
                    <span>Enable Live Chat for viewers</span>
                  </label>
                  <label className="check-field">
                    <input
                      type="checkbox"
                      checked={saveVod}
                      onChange={(e) => setSaveVod(e.target.checked)}
                    />
                    <span>Automatically record VOD replay after stream ends</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  className="page-btn"
                  onClick={handleSaveSettings}
                >
                  {savedSuccess ? <Check size={14} className="text-green-400" /> : null}
                  <span>{savedSuccess ? 'Settings Saved!' : 'Save Details'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar Right Column */}
        <div className="live-side-col">
          {/* Real-time Signal Preview Box */}
          <div className="signal-monitor-card">
            {isLive ? (
              <div className="flex flex-col items-center">
                <div className="live-badge mb-2">
                  <i /> LIVE BROADCAST
                </div>
                <strong className="text-white">Signal Active</strong>
                <p className="text-xs text-green-400 font-semibold mt-1">1080p60 @ 6000 kbps</p>
              </div>
            ) : isConnecting ? (
              <div className="flex flex-col items-center">
                <div className="signal-radar">
                  <Wifi size={24} className="animate-bounce" />
                  <i />
                </div>
                <strong>Detecting Signal...</strong>
                <p>Waiting for RTMP handshake</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="signal-radar">
                  <Tv size={24} />
                  <i />
                </div>
                <strong>Offline Signal</strong>
                <p>Start streaming in OBS to preview</p>
              </div>
            )}
          </div>

          {/* Broadcast Action Card */}
          <div className="side-card">
            <div className="card-header">
              <Radio size={18} className="text-primary" />
              <span>Broadcast Control</span>
            </div>

            <p className="text-xs text-muted-foreground">
              {isLive
                ? 'Your stream is currently live and broadcasting to viewers.'
                : 'Click below to simulate starting the stream or toggle broadcast state.'}
            </p>

            <button
              className={`coral-button upload-publish-btn w-full ${isLive ? 'bg-rose-600 border-rose-500' : ''}`}
              onClick={handleToggleStream}
              disabled={isConnecting}
            >
              {isConnecting ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : isLive ? (
                <>
                  <Radio size={16} />
                  <span>End Stream Broadcast</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>Start Streaming Now</span>
                </>
              )}
            </button>

            <button
              className="outline-small justify-center w-full"
              onClick={() => copyToClipboard(`${serverUrl}/${streamKey}`, 'all')}
            >
              <Share2 size={14} />
              <span>{copied === 'all' ? 'Copied Full RTMP URI!' : 'Copy Combined RTMP URI'}</span>
            </button>
          </div>

          {/* OBS Studio Helper Guide Card */}
          <div className="obs-guide-card">
            <div className="obs-header">
              <span className="obs-logo-pill">OBS</span>
              <div>
                <h3 className="text-sm font-bold text-white">OBS Studio Guide</h3>
                <p className="text-xs text-muted-foreground">4 quick steps to connect</p>
              </div>
            </div>

            <div className="obs-steps-list">
              <div className="obs-step-item">
                <span className="obs-step-num">1</span>
                <span>Open <strong>OBS Studio</strong> &gt; go to <strong>Settings</strong> &gt; <strong>Stream</strong>.</span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">2</span>
                <span>Select <strong>Service: Custom...</strong></span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">3</span>
                <span>Paste the <strong>Server URL</strong> and <strong>Stream Key</strong> above.</span>
              </div>
              <div className="obs-step-item">
                <span className="obs-step-num">4</span>
                <span>Click <strong>Start Streaming</strong> in OBS!</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
