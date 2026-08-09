'use client'

import React, { useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import { Play, Pause, Volume2, VolumeX, Maximize, AlertCircle } from 'lucide-react'

interface PlayerProps {
  item?: any
  hlsUrl?: string
  poster?: string
}

export function Player({ item, hlsUrl, poster }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [streamError, setStreamError] = useState<string | null>(null)

  let streamSrc = hlsUrl || item?.hls_url || item?.hlsUrl || item?.videoUrl
  if (streamSrc && streamSrc.startsWith('/')) {
    streamSrc = `http://localhost:9000${streamSrc}`
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video || !streamSrc) return

    setStreamError(null)

    if (Hls.isSupported() && streamSrc.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      })
      hls.loadSource(streamSrc)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => setIsPlaying(false))
      })
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          console.error('HLS stream error:', data)
          setStreamError(`HLS Stream (${data.type})`)
        }
      })
      return () => {
        hls.destroy()
      }
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamSrc
      video.play().catch(() => setIsPlaying(false))
    } else if (streamSrc) {
      video.src = streamSrc
    }
  }, [streamSrc])

  return (
    <div className="player relative w-full aspect-video rounded-xl bg-black shadow-2xl overflow-hidden group">
      {streamError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 text-white p-4 text-center">
          <AlertCircle size={40} className="text-amber-400 mb-2" />
          <h4 className="font-bold text-lg">Stream Unavailable</h4>
          <p className="text-sm text-gray-400 max-w-md mt-1">
            The video stream standard ({streamSrc}) is currently transcoding or unreachable.
          </p>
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
