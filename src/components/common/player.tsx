'use client'

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Radio, Play, RefreshCw, Film, AlertCircle, Gauge, Loader2 } from 'lucide-react'
import { config } from '@/src/lib/config'

interface PlayerProps {
  item?: any
  hlsUrl?: string
  poster?: string
  isLive?: boolean
  onTimeUpdate?: (currentTimeSec: number) => void
  onEnded?: () => void
}

const SAMPLE_HLS_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
const PLAYBACK_SPEEDS = [0.5, 1, 1.25, 1.5, 2]

export function Player({ item, hlsUrl, poster, isLive, onTimeUpdate, onEnded }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [streamError, setStreamError] = useState<boolean>(false)
  const [activeSrc, setActiveSrc] = useState<string>('')
  const [isPlayingDemo, setIsPlayingDemo] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isBuffering, setIsBuffering] = useState(false)

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate
  }, [playbackRate, activeSrc])

  const rawSrc = hlsUrl || item?.hls_url || item?.hlsUrl || item?.videoUrl
  const isLivestream = Boolean(isLive || item?.live || item?.is_live || (hlsUrl && hlsUrl.includes('/live/')))

  useEffect(() => {
    let src = rawSrc
    if (src && src.startsWith('/')) {
      if (src.startsWith('/live/') || src.startsWith('/hls-streams/live/')) {
        src = `${config.srsUrl}${src}`
      } else {
        src = `${config.minioUrl}${src}`
      }
    }

    if (!src && isLivestream) {
      src = `${config.srsUrl}/live/sk_live_8h2k_92md_71px.m3u8`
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

    if (Hls.isSupported() && activeSrc.includes('.m3u8')) {
      hlsInstance = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingTimeOut: 4000,
        manifestLoadingMaxRetry: 1,
      })

      hlsInstance.loadSource(activeSrc)
      hlsInstance.attachMedia(video)

      hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
        setStreamError(false)
        video.play().catch(() => {})
      })

      hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          console.info(`[Player] Media source ${activeSrc} unreachable.`)
          hlsInstance?.destroy()
          if (!isPlayingDemo) {
            setStreamError(true)
          }
        }
      })

      return () => {
        if (hlsInstance) {
          hlsInstance.destroy()
        }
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
  }, [activeSrc, isPlayingDemo])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleWaiting = () => setIsBuffering(true)
    const handleReady = () => setIsBuffering(false)

    video.addEventListener('waiting', handleWaiting)
    video.addEventListener('seeking', handleWaiting)
    video.addEventListener('playing', handleReady)
    video.addEventListener('seeked', handleReady)
    video.addEventListener('canplay', handleReady)

    return () => {
      video.removeEventListener('waiting', handleWaiting)
      video.removeEventListener('seeking', handleWaiting)
      video.removeEventListener('playing', handleReady)
      video.removeEventListener('seeked', handleReady)
      video.removeEventListener('canplay', handleReady)
    }
  }, [streamError])

  const handlePlayDemoStream = () => {
    setIsPlayingDemo(true)
    setStreamError(false)
    setActiveSrc(SAMPLE_HLS_STREAM)
  }

  return (
    <div className="player relative w-full aspect-video rounded-2xl bg-black shadow-2xl overflow-hidden group border border-white/10">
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
                  <Radio size={32} className="animate-pulse" />
                </div>

                <span className="text-xs uppercase tracking-widest font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-3 py-1 rounded-full mb-3">
                  Streamer Đang Ngoại Tuyến
                </span>

                <h3 className="font-bold text-xl text-white mb-2">
                  {item?.title || 'Phòng Stream Đang Chờ Luồng Phát'}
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

                <span className="text-xs uppercase tracking-widest font-bold text-coral bg-coral/15 border border-coral/30 px-3 py-1 rounded-full mb-3">
                  VOD Đang Chờ Transcode
                </span>

                <h3 className="font-bold text-xl text-white mb-2">
                  {item?.title || 'Video Chưa Sẵn Sàng Stream'}
                </h3>

                <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                  File HLS `.m3u8` của video này đang trong tiến trình xử lý Transcode Worker hoặc MinIO S3 chưa khởi chạy. Bạn có thể xem thử Demo Stream bên dưới.
                </p>
              </>
            )}

            <div className="flex items-center gap-3 flex-wrap justify-center">
              <button
                onClick={handlePlayDemoStream}
                className="coral-button px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-gradient-to-r from-coral to-rose-500 text-white shadow-lg shadow-coral/30 hover:brightness-110 transition-all"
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
            controls
            playsInline
            crossOrigin="anonymous"
            poster={poster || item?.image || item?.thumbnail_url}
            onTimeUpdate={(e) => onTimeUpdate?.(e.currentTarget.currentTime)}
            onEnded={() => !isLivestream && onEnded?.()}
            className="w-full h-full object-cover"
          />
          {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-10">
              <Loader2 size={40} className="text-white/90 animate-spin" />
            </div>
          )}
          {!isLivestream && (
            <div className="player-extra-controls">
              <Gauge size={13} className="text-zinc-400" />
              <label htmlFor="playback-speed" className="sr-only">
                Tốc độ phát
              </label>
              <select
                id="playback-speed"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
              >
                {PLAYBACK_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s === 1 ? 'Bình thường' : `${s}x`}
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}
    </div>
  )
}
