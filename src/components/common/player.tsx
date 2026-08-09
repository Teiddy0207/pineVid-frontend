'use client'

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Radio, Play, RefreshCw, Tv } from 'lucide-react'

interface PlayerProps {
  item?: any
  hlsUrl?: string
  poster?: string
}

const SAMPLE_HLS_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'

export function Player({ item, hlsUrl, poster }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isLiveOffline, setIsLiveOffline] = useState(false)
  const [activeSrc, setActiveSrc] = useState<string>('')
  const [isPlayingDemo, setIsPlayingDemo] = useState(false)

  const rawSrc = hlsUrl || item?.hls_url || item?.hlsUrl || item?.videoUrl
  const isLivestreamItem = item?.live || item?.is_live || (hlsUrl && hlsUrl.includes('/live/'))

  useEffect(() => {
    let src = rawSrc
    if (src && src.startsWith('/')) {
      src = `http://localhost:9000${src}`
    }

    if (src) {
      setActiveSrc(src)
      setIsLiveOffline(false)
    } else {
      // If no stream URL provided, show offline screen for livestream
      setIsLiveOffline(true)
    }
  }, [rawSrc, hlsUrl, item])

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
        setIsLiveOffline(false)
        video.play().catch(() => {})
      })

      hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          console.info(`[Player] Stream ${activeSrc} unreachable.`)
          hlsInstance?.destroy()
          // If actual live stream from SRS is unreachable and not playing demo, show Offline Overlay
          if (!isPlayingDemo) {
            setIsLiveOffline(true)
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
          setIsLiveOffline(true)
        }
      }
    }
  }, [activeSrc, isPlayingDemo])

  const handlePlayDemoStream = () => {
    setIsPlayingDemo(true)
    setIsLiveOffline(false)
    setActiveSrc(SAMPLE_HLS_STREAM)
  }

  return (
    <div className="player relative w-full aspect-video rounded-2xl bg-black shadow-2xl overflow-hidden group border border-white/10">
      {isLiveOffline ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 text-white p-6 text-center z-10">
          {/* Background Poster Blur */}
          {poster || item?.image ? (
            <img
              src={poster || item?.image}
              alt="Stream poster"
              className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md"
            />
          ) : null}

          <div className="relative z-10 flex flex-col items-center max-w-lg">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-500">
              <Radio size={32} className="animate-pulse" />
            </div>

            <span className="text-xs uppercase tracking-widest font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-3 py-1 rounded-full mb-3">
              Streamer Offline
            </span>

            <h3 className="font-bold text-xl text-white mb-2">
              {item?.title || 'Phòng Stream Đang Chờ Luồng Phát'}
            </h3>

            <p className="text-xs text-gray-400 mb-6 leading-relaxed">
              Streamer chưa bật OBS Studio hoặc luồng phát trực tiếp chưa kết nối. Khán giả có thể tham gia Live Chat bên cạnh hoặc xem thử video mẫu HLS.
            </p>

            <div className="flex items-center gap-3 flex-wrap justify-center">
              <button
                onClick={handlePlayDemoStream}
                className="coral-button px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-gradient-to-r from-coral to-rose-500 text-white shadow-lg shadow-coral/30 hover:brightness-110 transition-all"
              >
                <Play size={15} fill="currentColor" /> Xem Video Mẫu (Demo Stream)
              </button>

              <button
                onClick={() => {
                  let src = rawSrc
                  if (src && src.startsWith('/')) src = `http://localhost:9000${src}`
                  if (src) {
                    setIsPlayingDemo(false)
                    setIsLiveOffline(false)
                    setActiveSrc(src)
                  }
                }}
                className="glass-button px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all"
              >
                <RefreshCw size={14} /> Thử Kết Nối Lại
              </button>
            </div>
          </div>
        </div>
      ) : (
        <video
          ref={videoRef}
          controls
          playsInline
          poster={poster || item?.image}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  )
}
