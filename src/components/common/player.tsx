'use client'

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import {
  Radio,
  Play,
  Pause,
  RefreshCw,
  Film,
  Loader2,
  Volume1,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RectangleHorizontal,
  Check,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { usePlaybackProgress } from '@/src/features/video/hooks/use-playback-progress'
import { config } from '@/src/lib/config'

interface PlayerProps {
  progressVideoId?: string
  initialPosition?: number
  item?: any
  hlsUrl?: string
  poster?: string
  isLive?: boolean
  muted?: boolean
  loop?: boolean
  // Reels mode: no control bar at all, just a thin progress line — a seek
  // scrubber doesn't belong in the feed, and its touch target would swallow
  // the vertical swipe gestures on mobile. Taps fall through to the caller.
  hideNativeControls?: boolean
  // Paints a blurred, live-sampled copy of the current frame behind the
  // player (YouTube's "ambient mode"). The parent must not clip overflow.
  ambient?: boolean
  theaterMode?: boolean
  onToggleTheater?: () => void
  onTimeUpdate?: (currentTimeSec: number) => void
  onEnded?: () => void
}

type PlayerMode = 'vod' | 'live' | 'reel'

const SAMPLE_HLS_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const CONTROLS_HIDE_MS = 2500
const DOUBLE_TAP_MS = 280
const SEEK_STEP_SEC = 10
// How far behind the live edge counts as "not live" (the badge turns grey
// and becomes a jump-to-live button).
const LIVE_EDGE_SLACK_SEC = 10

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

export function Player({
  progressVideoId,
  initialPosition = 0,
  item,
  hlsUrl,
  poster,
  isLive,
  muted,
  loop,
  hideNativeControls,
  ambient,
  theaterMode,
  onToggleTheater,
  onTimeUpdate,
  onEnded,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const resumeApplied = useRef(false)
  const playerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const ambientRef = useRef<HTMLCanvasElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTapRef = useRef(0)
  const seekFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onToggleTheaterRef = useRef(onToggleTheater)
  onToggleTheaterRef.current = onToggleTheater

  const [streamError, setStreamError] = useState<boolean>(false)
  const [activeSrc, setActiveSrc] = useState<string>('')
  const [isPlayingDemo, setIsPlayingDemo] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isBuffering, setIsBuffering] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedEnd, setBufferedEnd] = useState(0)
  const [behindLive, setBehindLive] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [openMenu, setOpenMenu] = useState<'speed' | 'quality' | null>(null)
  const menuOpen = openMenu !== null
  const [qualityLevels, setQualityLevels] = useState<{ index: number; height: number; bitrate: number }[]>([])
  const [selectedLevel, setSelectedLevel] = useState(-1)
  const [playingLevel, setPlayingLevel] = useState(-1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [scrubTime, setScrubTime] = useState<number | null>(null)
  const [hoverPreview, setHoverPreview] = useState<{ x: number; time: number } | null>(null)
  const [seekFlash, setSeekFlash] = useState<{ side: 'left' | 'right'; seconds: number; key: number } | null>(null)

  usePlaybackProgress(videoRef, progressVideoId, initialPosition, !!activeSrc && !isPlayingDemo && !streamError)

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate
  }, [playbackRate, activeSrc])

  const restorePosition = (video: HTMLVideoElement) => {
    setDuration(video.duration)
    // HLS can initially report an unknown duration; retry on durationchange.
    if (!resumeApplied.current && Number.isFinite(video.duration) && video.duration > 0) {
      resumeApplied.current = true
      if (initialPosition > 0 && initialPosition < video.duration) video.currentTime = initialPosition
    }
  }

  const rawSrc = hlsUrl || item?.hls_url || item?.hlsUrl || item?.videoUrl
  const isLivestream = Boolean(isLive || item?.live || item?.is_live || (hlsUrl && hlsUrl.includes('/live/')))
  const mode: PlayerMode = isLivestream ? 'live' : hideNativeControls ? 'reel' : 'vod'

  useEffect(() => {
    let src = rawSrc
    if (src && src.startsWith('/')) {
      if (src.startsWith('/v1/')) {
        src = `${config.apiUrl.replace(/\/v1\/?$/, '')}${src}`
      } else if (src.startsWith('/live/') || src.startsWith('/abr/') || src.startsWith('/hls-streams/live/')) {
        src = `${config.srsUrl}${src}`
      } else {
        src = `${config.minioUrl}${src}`
      }
    }

    if (!src) {
      src = SAMPLE_HLS_STREAM
    }

    if (src) {
      setActiveSrc(src)
      setStreamError(false)
    }
  }, [rawSrc, hlsUrl, item, isLivestream])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeSrc) return

    let hlsInstance: Hls | null = null
    let liveRetry: ReturnType<typeof setTimeout> | undefined
    let liveRetries = 0
    let discoveryAttempts = 0
    let disposed = false
    if (muted !== undefined) video.muted = muted

    if (Hls.isSupported() && activeSrc.includes('.m3u8')) {
      hlsInstance = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        // Start at the lowest rendition (hls.js sorts levels by bitrate, so 0 = 480p);
        // ABR moves up to 720p once bandwidth is measured. Avoids the ~11 s startup
        // stall on slow links (abr_check.js, 1.2 Mbit/s, 25/11/2026).
        startLevel: isLivestream ? undefined : 0,
        manifestLoadingTimeOut: 4000,
        manifestLoadingMaxRetry: isLivestream ? 6 : 1,
        manifestLoadingRetryDelay: 2000,
      })

      hlsInstance.loadSource(activeSrc)
      hlsInstance.attachMedia(video)
      hlsRef.current = hlsInstance
      setQualityLevels([])
      setSelectedLevel(-1)
      setPlayingLevel(-1)

      hlsInstance.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setStreamError(false)
        // Discover late renditions without restarting playback when the
        // available quality list has not changed (e.g. a 480p source).
        const discover = async () => {
          if (disposed || discoveryAttempts++ >= 6) return
          try {
            const response = await fetch(activeSrc, { cache: 'no-store' })
            if (response.ok) {
              const master = await response.text()
              const count = (master.match(/#EXT-X-STREAM-INF:/g) || []).length
              if (!disposed && count > data.levels.length) {
                hlsInstance?.loadSource(activeSrc)
                return
              }
            }
          } catch { /* The current rendition can keep playing. */ }
          if (!disposed) liveRetry = setTimeout(discover, 5000)
        }
        if (isLivestream && activeSrc.includes('/master.m3u8') && data.levels.length < 3 && discoveryAttempts < 6) {
          clearTimeout(liveRetry)
          liveRetry = setTimeout(discover, 5000)
        }
        // One entry per rendition in the master playlist (720p, 480p, …),
        // highest first; a rendition without a height can't be labelled.
        setQualityLevels(
          data.levels
            .map((level, index) => ({ index, height: level.height, bitrate: level.bitrate }))
            .filter((level) => level.height > 0)
            .sort((a, b) => b.height - a.height)
        )
        video.play().catch(() => {})
      })

      hlsInstance.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => setPlayingLevel(data.level))

      hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (isLivestream && data.type === Hls.ErrorTypes.NETWORK_ERROR && liveRetries++ < 6) {
            clearTimeout(liveRetry)
            liveRetry = setTimeout(() => hlsInstance?.loadSource(activeSrc), 3000)
            return
          }
          clearTimeout(liveRetry)
          disposed = true
          console.info(`[Player] Media source ${activeSrc} unreachable.`)
          hlsInstance?.destroy()
          if (!isPlayingDemo) {
            setStreamError(true)
          }
        }
      })

      return () => {
        disposed = true
        clearTimeout(liveRetry)
        if (hlsInstance) {
          hlsInstance.destroy()
        }
        hlsRef.current = null
      }
    } else if (activeSrc) {
      video.src = activeSrc
      video.play().catch(() => {})
      video.onerror = () => {
        if (!isPlayingDemo) {
          setStreamError(true)
        }
      }
    }
  }, [activeSrc, isPlayingDemo, muted])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleWaiting = () => setIsBuffering(true)
    const handleReady = () => setIsBuffering(false)
    const handlePlay = () => {
      setIsPlaying(true)
      scheduleHide()
    }
    const handlePause = () => setIsPlaying(false)
    const handleVolumeChange = () => {
      setIsMuted(video.muted)
      setVolume(video.volume)
    }
    handleVolumeChange()

    video.addEventListener('waiting', handleWaiting)
    video.addEventListener('seeking', handleWaiting)
    video.addEventListener('playing', handleReady)
    video.addEventListener('seeked', handleReady)
    video.addEventListener('canplay', handleReady)
    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)
    video.addEventListener('volumechange', handleVolumeChange)

    return () => {
      video.removeEventListener('waiting', handleWaiting)
      video.removeEventListener('seeking', handleWaiting)
      video.removeEventListener('playing', handleReady)
      video.removeEventListener('seeked', handleReady)
      video.removeEventListener('canplay', handleReady)
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
      video.removeEventListener('volumechange', handleVolumeChange)
    }
  }, [streamError])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!playerRef.current && document.fullscreenElement === playerRef.current)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current)
      if (seekFlashTimerRef.current) clearTimeout(seekFlashTimerRef.current)
    }
  }, [])

  // Ambient glow: copy the current frame into a tiny canvas a few times a
  // second; CSS blurs and scales it up behind the player. drawImage on a
  // cross-origin frame only taints the canvas (we never read pixels back),
  // so this works regardless of the media server's CORS headers.
  useEffect(() => {
    if (!ambient || streamError) return
    const video = videoRef.current
    const canvas = ambientRef.current
    const ctx = canvas?.getContext('2d')
    if (!video || !canvas || !ctx) return

    let raf = 0
    let last = 0
    const draw = () => {
      if (video.readyState < 2) return
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      } catch {}
    }
    const loop = (ts: number) => {
      if (ts - last > 150) {
        draw()
        last = ts
      }
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      draw()
    }

    video.addEventListener('play', start)
    video.addEventListener('pause', stop)
    video.addEventListener('ended', stop)
    video.addEventListener('seeked', draw)
    video.addEventListener('loadeddata', draw)
    if (!video.paused) start()

    return () => {
      cancelAnimationFrame(raf)
      video.removeEventListener('play', start)
      video.removeEventListener('pause', stop)
      video.removeEventListener('ended', stop)
      video.removeEventListener('seeked', draw)
      video.removeEventListener('loadeddata', draw)
    }
  }, [ambient, streamError, activeSrc])

  // Controls stay up while paused, scrubbing or with the speed menu open;
  // otherwise they fade out a moment after the last pointer activity.
  const chromeVisible = mode !== 'reel' && (controlsVisible || !isPlaying || menuOpen || scrubTime !== null)
  const chromeVisibleRef = useRef(chromeVisible)
  chromeVisibleRef.current = chromeVisible

  function scheduleHide() {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    hideTimerRef.current = setTimeout(() => setControlsVisible(false), CONTROLS_HIDE_MS)
  }

  function showControls() {
    setControlsVisible(true)
    scheduleHide()
  }

  function hideControls() {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    setControlsVisible(false)
    setOpenMenu(null)
  }

  function togglePlay() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  function toggleMute() {
    const video = videoRef.current
    if (!video) return
    if (video.muted && video.volume === 0) video.volume = 0.5
    video.muted = !video.muted
  }

  function changeVolume(next: number) {
    const video = videoRef.current
    if (!video) return
    const clamped = Math.min(1, Math.max(0, next))
    video.volume = clamped
    video.muted = clamped === 0
  }

  function toggleFullscreen() {
    const el = playerRef.current
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
      return
    }
    if (el?.requestFullscreen) {
      el.requestFullscreen()
        .then(() => {
          // Landscape videos on phones: rotate into landscape like native apps.
          if (video && video.videoWidth > video.videoHeight) {
            ;(screen.orientation as any)?.lock?.('landscape').catch(() => {})
          }
        })
        .catch(() => {})
    } else {
      // iPhone Safari has no element fullscreen, only the native video one.
      video?.webkitEnterFullscreen?.()
    }
  }

  function seekBy(delta: number, side: 'left' | 'right') {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.duration)) return
    video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + delta))
    setSeekFlash((prev) => ({
      side,
      // Consecutive taps on the same side add up, like YouTube's "20 giây".
      seconds: prev && prev.side === side ? prev.seconds + Math.abs(delta) : Math.abs(delta),
      key: Date.now(),
    }))
    if (seekFlashTimerRef.current) clearTimeout(seekFlashTimerRef.current)
    seekFlashTimerRef.current = setTimeout(() => setSeekFlash(null), 650)
  }

  function goLive() {
    const video = videoRef.current
    if (!video || video.seekable.length === 0) return
    video.currentTime = video.seekable.end(video.seekable.length - 1) - 1
    video.play().catch(() => {})
  }

  // Mouse: click plays/pauses, double-click toggles fullscreen.
  // Touch: tap shows/hides the controls, double-tap on the left/right third
  // seeks ±10s (repeat taps keep seeking), double-tap in the middle plays/pauses.
  function handleSurfacePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (menuOpen) {
      setOpenMenu(null)
      return
    }

    const now = Date.now()
    const isDoubleTap = now - lastTapRef.current < DOUBLE_TAP_MS
    lastTapRef.current = now

    if (e.pointerType === 'mouse') {
      togglePlay()
      if (isDoubleTap) toggleFullscreen()
      showControls()
      return
    }

    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const side = x < rect.width / 3 ? 'left' : x > (rect.width * 2) / 3 ? 'right' : 'center'

    if (isDoubleTap) {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current)
      if (mode === 'vod' && side !== 'center') {
        seekBy(side === 'left' ? -SEEK_STEP_SEC : SEEK_STEP_SEC, side)
      } else {
        togglePlay()
      }
      return
    }

    if (tapTimerRef.current) clearTimeout(tapTimerRef.current)
    tapTimerRef.current = setTimeout(() => {
      if (chromeVisibleRef.current && videoRef.current && !videoRef.current.paused) hideControls()
      else showControls()
    }, DOUBLE_TAP_MS)
  }

  function timeAtPointer(clientX: number) {
    const rail = progressRef.current
    if (!rail || !duration) return { x: 0, time: 0 }
    const rect = rail.getBoundingClientRect()
    const x = Math.min(rect.width, Math.max(0, clientX - rect.left))
    return { x, time: (x / rect.width) * duration }
  }

  function handleProgressPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!duration) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setScrubTime(timeAtPointer(e.clientX).time)
  }

  function handleProgressPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const at = timeAtPointer(e.clientX)
    if (scrubTime !== null) setScrubTime(at.time)
    if (e.pointerType === 'mouse' || scrubTime !== null) setHoverPreview(at)
  }

  function handleProgressPointerUp() {
    const video = videoRef.current
    if (video && scrubTime !== null) video.currentTime = scrubTime
    setScrubTime(null)
    setHoverPreview(null)
    showControls()
  }

  // Keyboard shortcuts (YouTube's set), ignored while typing in a field.
  useEffect(() => {
    if (mode === 'reel' || streamError) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return
      const video = videoRef.current
      if (!video) return
      const target = e.target as HTMLElement | null
      const playerFocused = !!playerRef.current && playerRef.current.contains(document.activeElement)

      switch (e.key) {
        case ' ':
          // Space on a focused button activates that button instead.
          if (target?.tagName === 'BUTTON' && !playerFocused) return
          e.preventDefault()
          togglePlay()
          break
        case 'k':
        case 'K':
          togglePlay()
          break
        case 'm':
        case 'M':
          toggleMute()
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 't':
        case 'T':
          if (!onToggleTheaterRef.current) return
          onToggleTheaterRef.current()
          break
        case 'ArrowLeft':
        case 'j':
        case 'J':
          if (mode !== 'vod') return
          e.preventDefault()
          seekBy(e.key === 'ArrowLeft' ? -5 : -SEEK_STEP_SEC, 'left')
          break
        case 'ArrowRight':
        case 'l':
        case 'L':
          if (mode !== 'vod') return
          e.preventDefault()
          seekBy(e.key === 'ArrowRight' ? 5 : SEEK_STEP_SEC, 'right')
          break
        case 'ArrowUp':
        case 'ArrowDown':
          // Only when the player has focus, so arrows still scroll the page.
          if (!playerFocused) return
          e.preventDefault()
          changeVolume(video.volume + (e.key === 'ArrowUp' ? 0.05 : -0.05))
          break
        default:
          return
      }
      showControls()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mode, streamError, duration])

  const handlePlayDemoStream = () => {
    setIsPlayingDemo(true)
    setStreamError(false)
    setActiveSrc(SAMPLE_HLS_STREAM)
  }

  const shownTime = scrubTime ?? currentTime
  const playedPct = duration ? Math.min(100, (shownTime / duration) * 100) : 0
  const bufferedPct = duration ? Math.min(100, (bufferedEnd / duration) * 100) : 0
  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

  const volumeControl = (
    <div className="pv-volume">
      <button
        type="button"
        className="pv-btn"
        onClick={toggleMute}
        aria-label={isMuted ? 'Bật âm thanh (m)' : 'Tắt âm thanh (m)'}
        title={isMuted ? 'Bật âm thanh (m)' : 'Tắt âm thanh (m)'}
      >
        <VolumeIcon size={18} />
      </button>
      <input
        type="range"
        className="pv-volume-slider"
        min={0}
        max={1}
        step={0.05}
        value={isMuted ? 0 : volume}
        onChange={(e) => changeVolume(Number(e.target.value))}
        aria-label="Âm lượng"
      />
    </div>
  )

  function toggleMenu(menu: 'speed' | 'quality') {
    setOpenMenu((current) => (current === menu ? null : menu))
    showControls()
  }

  // currentLevel switches immediately (flushing the buffer), like YouTube;
  // -1 hands control back to hls.js's bandwidth-based auto selection.
  function selectQuality(levelIndex: number) {
    if (hlsRef.current) hlsRef.current.currentLevel = levelIndex
    setSelectedLevel(levelIndex)
    setOpenMenu(null)
  }

  const playingHeight = qualityLevels.find((l) => l.index === playingLevel)?.height
  const qualityLabel = (height: number) => `${height}p`
  const qualityControl =
    qualityLevels.length > 1 ? (
      <div className="pv-speed">
        <button
          type="button"
          className="pv-btn pv-speed-btn pv-quality-btn"
          onClick={() => toggleMenu('quality')}
          aria-haspopup="menu"
          aria-expanded={openMenu === 'quality'}
          title="Chất lượng"
        >
          {playingHeight ? qualityLabel(playingHeight) : 'Auto'}
          {playingHeight !== undefined && playingHeight >= 720 && <sup className="pv-hd">HD</sup>}
        </button>
        {openMenu === 'quality' && (
          <div className="pv-menu" role="menu">
            <div className="pv-menu-title">Chất lượng</div>
            {qualityLevels.map((level) => (
              <button
                key={level.index}
                type="button"
                role="menuitemradio"
                aria-checked={selectedLevel === level.index}
                className={selectedLevel === level.index ? 'active' : ''}
                onClick={() => selectQuality(level.index)}
              >
                <span>
                  {qualityLabel(level.height)}
                  {level.height >= 720 && <sup className="pv-hd">HD</sup>}
                </span>
                {selectedLevel === level.index && <Check size={15} />}
              </button>
            ))}
            <button
              type="button"
              role="menuitemradio"
              aria-checked={selectedLevel === -1}
              className={selectedLevel === -1 ? 'active' : ''}
              onClick={() => selectQuality(-1)}
            >
              <span>
                Tự động
                {selectedLevel === -1 && playingHeight ? (
                  <small className="pv-menu-hint"> ({qualityLabel(playingHeight)})</small>
                ) : null}
              </span>
              {selectedLevel === -1 && <Check size={15} />}
            </button>
          </div>
        )}
      </div>
    ) : null

  const fullscreenButton = (
    <button
      type="button"
      className="pv-btn"
      onClick={toggleFullscreen}
      aria-label={isFullscreen ? 'Thoát toàn màn hình (f)' : 'Toàn màn hình (f)'}
      title={isFullscreen ? 'Thoát toàn màn hình (f)' : 'Toàn màn hình (f)'}
    >
      {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
    </button>
  )

  const playButton = (
    <button
      type="button"
      className="pv-btn"
      onClick={togglePlay}
      aria-label={isPlaying ? 'Tạm dừng (k)' : 'Phát (k)'}
      title={isPlaying ? 'Tạm dừng (k)' : 'Phát (k)'}
    >
      {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
    </button>
  )

  return (
    <div className={`pv-shell${ambient ? ' pv-has-ambient' : ''}`}>
      {ambient && !streamError && (
        <canvas ref={ambientRef} width={32} height={18} className="pv-ambient" aria-hidden="true" />
      )}
      <div
        ref={playerRef}
        className={`player pv-player pv-mode-${mode}${chromeVisible ? ' pv-chrome-on' : ''}${
          isPlaying && !chromeVisible && mode !== 'reel' ? ' pv-idle' : ''
        }${isFullscreen ? ' pv-fullscreen' : ''} relative w-full aspect-video rounded-2xl bg-black shadow-2xl overflow-hidden group border border-white/10`}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && mode !== 'reel') showControls()
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse' && isPlaying && !menuOpen && scrubTime === null) hideControls()
        }}
      >
        {streamError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 text-white p-6 text-center z-10">
            {/* Background Poster Blur */}
            {poster || item?.image || item?.thumbnail_url ? (
              <img
                src={poster || item?.image || item?.thumbnail_url}
                alt="Ảnh bìa video"
                className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md"
              />
            ) : null}

            <div className="relative z-10 flex flex-col items-center max-w-lg">
              {isLivestream ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-500">
                    <Radio size={32} />
                  </div>

                  <span className="text-xs font-semibold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-3 py-1 rounded-full mb-3">
                    Streamer đang ngoại tuyến
                  </span>

                  <h3 className="font-bold text-xl text-white mb-2">
                    {item?.title || 'Phòng stream đang chờ luồng phát'}
                  </h3>

                  <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                    Streamer chưa bật OBS Studio hoặc luồng phát trực tiếp chưa kết nối. Khán giả có thể tham gia Live Chat bên cạnh hoặc xem thử video mẫu HLS.
                  </p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-coral/10 border border-coral/30 flex items-center justify-center mb-4 text-coral">
                    <Film size={32} />
                  </div>

                  <span className="text-xs font-semibold text-coral bg-coral/15 border border-coral/30 px-3 py-1 rounded-full mb-3">
                    Video đang được xử lý
                  </span>

                  <h3 className="font-bold text-xl text-white mb-2">
                    {item?.title || 'Video chưa sẵn sàng'}
                  </h3>

                  <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                    File HLS `.m3u8` của video này đang trong tiến trình xử lý Transcode Worker hoặc MinIO S3 chưa khởi chạy. Bạn có thể xem thử Demo Stream bên dưới.
                  </p>
                </>
              )}

              <div className="flex items-center gap-3 flex-wrap justify-center">
                <button
                  onClick={handlePlayDemoStream}
                  className="coral-button px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-coral text-white hover:brightness-110 transition-all"
                >
                  <Play size={15} fill="currentColor" /> Xem Video Mẫu (Demo Player)
                </button>

                <button
                  onClick={() => {
                    let src = rawSrc
                    if (src && src.startsWith('/')) src = `http://localhost:9000${src}`
                    if (src) {
                      setIsPlayingDemo(false)
                      setStreamError(false)
                      setActiveSrc(src)
                    }
                  }}
                  className="glass-button px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all"
                >
                  <RefreshCw size={14} /> Thử Tải Lại Video
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              loop={loop}
              crossOrigin="anonymous"
              poster={poster || item?.image || item?.thumbnail_url}
              onTimeUpdate={(e) => {
                const video = e.currentTarget
                setCurrentTime(video.currentTime)
                onTimeUpdate?.(video.currentTime)
                if (mode === 'live' && video.seekable.length > 0) {
                  setBehindLive(video.seekable.end(video.seekable.length - 1) - video.currentTime > LIVE_EDGE_SLACK_SEC)
                }
              }}
              onLoadedMetadata={(e) => restorePosition(e.currentTarget)}
              onDurationChange={(e) => restorePosition(e.currentTarget)}
              onProgress={(e) => {
                const video = e.currentTarget
                let end = 0
                for (let i = 0; i < video.buffered.length; i++) {
                  if (video.buffered.start(i) <= video.currentTime + 0.5) end = Math.max(end, video.buffered.end(i))
                }
                setBufferedEnd(end)
              }}
              onEnded={() => !isLivestream && onEnded?.()}
              className="pv-video w-full h-full"
            />

            {/* Gesture surface: sits over the video, under the controls. */}
            {mode !== 'reel' && <div className="pv-gesture" onPointerUp={handleSurfacePointerUp} />}

            {isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[3]">
                <Loader2 size={42} className="text-white/90 animate-spin drop-shadow-lg" />
              </div>
            )}

            {mode !== 'reel' && !isPlaying && !isBuffering && (
              <button type="button" className="pv-center-play" onClick={togglePlay} aria-label="Phát">
                <Play size={28} fill="currentColor" />
              </button>
            )}

            {seekFlash && (
              <div key={seekFlash.key} className={`pv-seek-flash pv-seek-${seekFlash.side}`} aria-hidden="true">
                {seekFlash.side === 'left' ? <ChevronsLeft size={26} /> : <ChevronsRight size={26} />}
                <span>{seekFlash.seconds} giây</span>
              </div>
            )}

            {mode === 'vod' && (
              <div className={`pv-controls${scrubTime !== null ? ' pv-scrubbing' : ''}`}>
                <div
                  ref={progressRef}
                  className="pv-progress"
                  role="slider"
                  tabIndex={0}
                  aria-label="Tiến độ video"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration) || 0}
                  aria-valuenow={Math.round(shownTime)}
                  aria-valuetext={`${formatTime(shownTime)} / ${formatTime(duration)}`}
                  onPointerDown={handleProgressPointerDown}
                  onPointerMove={handleProgressPointerMove}
                  onPointerUp={handleProgressPointerUp}
                  onPointerCancel={handleProgressPointerUp}
                  onPointerLeave={() => scrubTime === null && setHoverPreview(null)}
                >
                  <div className="pv-progress-rail">
                    <span className="pv-progress-buffer" style={{ width: `${bufferedPct}%` }} />
                    <span className="pv-progress-fill" style={{ width: `${playedPct}%` }} />
                    <span className="pv-progress-thumb" style={{ left: `${playedPct}%` }} />
                  </div>
                  {hoverPreview && (
                    <span className="pv-progress-tooltip" style={{ left: hoverPreview.x }}>
                      {formatTime(hoverPreview.time)}
                    </span>
                  )}
                </div>

                <div className="pv-bar">
                  {playButton}
                  {volumeControl}
                  <span className="pv-time">
                    {formatTime(shownTime)}
                    <span> / {formatTime(duration)}</span>
                  </span>
                  <span className="pv-spacer" />

                  {qualityControl}

                  <div className="pv-speed">
                    <button
                      type="button"
                      className="pv-btn pv-speed-btn"
                      onClick={() => toggleMenu('speed')}
                      aria-haspopup="menu"
                      aria-expanded={openMenu === 'speed'}
                      title="Tốc độ phát"
                    >
                      {playbackRate}x
                    </button>
                    {openMenu === 'speed' && (
                      <div className="pv-menu" role="menu">
                        <div className="pv-menu-title">Tốc độ phát</div>
                        {PLAYBACK_SPEEDS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            role="menuitemradio"
                            aria-checked={s === playbackRate}
                            className={s === playbackRate ? 'active' : ''}
                            onClick={() => {
                              setPlaybackRate(s)
                              setOpenMenu(null)
                            }}
                          >
                            {s === 1 ? 'Bình thường' : `${s}x`}
                            {s === playbackRate && <Check size={15} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {onToggleTheater && (
                    <button
                      type="button"
                      className="pv-btn pv-theater"
                      onClick={onToggleTheater}
                      aria-label={theaterMode ? 'Chế độ mặc định (t)' : 'Chế độ rạp chiếu (t)'}
                      title={theaterMode ? 'Chế độ mặc định (t)' : 'Chế độ rạp chiếu (t)'}
                    >
                      <RectangleHorizontal size={18} strokeWidth={theaterMode ? 2.6 : 2} />
                    </button>
                  )}
                  {fullscreenButton}
                </div>
              </div>
            )}

            {mode === 'live' && (
              <div className="pv-controls">
                {/* A solid red bar instead of a seek bar — a live edge has no
                    meaningful duration to scrub through. */}
                <div className="pv-progress pv-progress-live" aria-hidden="true">
                  <div className="pv-progress-rail">
                    <span className="pv-progress-fill" style={{ width: '100%' }} />
                  </div>
                </div>
                <div className="pv-bar">
                  {playButton}
                  {volumeControl}
                  <button
                    type="button"
                    className={`pv-live-badge${behindLive ? ' behind' : ''}`}
                    onClick={goLive}
                    disabled={!behindLive}
                    title={behindLive ? 'Quay về trực tiếp' : 'Đang phát trực tiếp'}
                  >
                    <i className="pv-live-dot" /> LIVE
                  </button>
                  <span className="pv-spacer" />
                  {qualityControl}
                  {fullscreenButton}
                </div>
              </div>
            )}

            {mode === 'reel' && (
              <div className="pv-reel-progress" aria-hidden="true">
                <span style={{ width: `${playedPct}%` }} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
