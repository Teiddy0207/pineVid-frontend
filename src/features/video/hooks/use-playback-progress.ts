
'use client'

import { useEffect, type RefObject } from 'react'
import { apiFetch, getAuthToken } from '@/src/lib/api/client'

// Serialize requests so an older checkpoint cannot overtake a newer one.
export function usePlaybackProgress(ref: RefObject<HTMLVideoElement | null>, id: string | undefined, initialPosition: number, enabled: boolean) {
  useEffect(() => {
    const video = ref.current
    if (!id || !video || !enabled || !getAuthToken()) return
    let position = initialPosition
    let completed = false
    let dirty = false
    let restoring = initialPosition > 0
    let stopped = false
    let sending = false
    let pending: { position_seconds: number; completed: boolean; duration_seconds: number } | null = null
    const drain = async () => {
      if (sending) return
      sending = true
      while (pending) {
        const checkpoint = pending
        pending = null
        try {
          await apiFetch(`/videos/${id}/progress`, { method: 'PUT', body: JSON.stringify(checkpoint), keepalive: true })
        } catch {
          // Retry the most recent state at the next checkpoint, while mounted.
          if (!stopped && !pending) dirty = true
          break
        }
      }
      sending = false
      if (pending) void drain()
    }
    const sample = () => {
      if (restoring || !Number.isFinite(video.duration) || video.readyState < 1) return
      position = video.currentTime
      completed = video.ended
      dirty = true
    }
    const flush = () => {
      if (!dirty) return
      dirty = false
      pending = { position_seconds: position, completed, duration_seconds: Number.isFinite(video.duration) ? video.duration : 0 }
      void drain()
    }
    const seeked = () => { restoring = false; sample(); flush() }
    const metadata = () => { restoring = false }
    const pause = () => { sample(); flush() }
    const ended = () => { restoring = false; sample(); completed = true; flush() }
    const hidden = () => { if (document.visibilityState === 'hidden') flush() }
    video.addEventListener('loadedmetadata', metadata)
    video.addEventListener('timeupdate', sample)
    video.addEventListener('seeked', seeked)
    video.addEventListener('pause', pause)
    video.addEventListener('ended', ended)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    const timer = setInterval(() => { if (!video.paused) flush() }, 10000)
    return () => {
      stopped = true
      flush()
      clearInterval(timer)
      video.removeEventListener('loadedmetadata', metadata)
      video.removeEventListener('timeupdate', sample)
      video.removeEventListener('seeked', seeked)
      video.removeEventListener('pause', pause)
      video.removeEventListener('ended', ended)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [ref, id, initialPosition, enabled])
}
