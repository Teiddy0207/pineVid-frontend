'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { MoreVertical, Bookmark, Link as LinkIcon } from 'lucide-react'
import { VideoItem } from '@/src/types'
import { Avatar } from './avatar'
import { LiveBadge } from './live-badge'
import { videoApi } from '@/src/lib/api/video'
import { useToast } from './toast-provider'
import { config } from '@/src/lib/config'

const PREVIEW_HOVER_DELAY_MS = 450

interface VideoCardProps {
  item: VideoItem
  onClick: () => void
  compact?: boolean
}

export function VideoCard({ item, onClick, compact = false }: VideoCardProps) {
  const toast = useToast()
  const [previewDuration, setPreviewDuration] = useState(0)
  const durationSeconds = item.duration_seconds || previewDuration || item.duration.split(':').reduce((total, part) => total * 60 + Number(part), 0)
  const watchedPercent = item.completed ? 100 : durationSeconds > 0 ? Math.min(100, ((item.position_seconds || 0) / durationSeconds) * 100) : 0
  const hasProgress = !!item.completed || (item.position_seconds || 0) > 0
  const position = Math.floor(item.position_seconds || 0)
  const resumeTime = `${Math.floor(position / 60)}:${String(position % 60).padStart(2, '0')}`
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const previewVideoRef = useRef<HTMLVideoElement>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [previewActive, setPreviewActive] = useState(false)

  const rawPreviewSrc = item.hls_url || item.hlsUrl
  const previewSrc = useMemo(() => {
    if (!rawPreviewSrc || item.live) return undefined
    if (rawPreviewSrc.startsWith('/')) {
      return rawPreviewSrc.startsWith('/live/')
        ? `${config.srsUrl}${rawPreviewSrc}`
        : `${config.minioUrl}${rawPreviewSrc}`
    }
    return rawPreviewSrc
  }, [rawPreviewSrc, item.live])

  const handlePreviewEnter = () => {
    if (!previewSrc) return
    hoverTimerRef.current = setTimeout(() => setPreviewActive(true), PREVIEW_HOVER_DELAY_MS)
  }

  const handlePreviewLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setPreviewActive(false)
  }

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!previewActive || !previewSrc) return
    const video = previewVideoRef.current
    if (!video) return

    let hlsInstance: Hls | null = null

    if (Hls.isSupported() && previewSrc.includes('.m3u8')) {
      hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: true, startPosition: item.position_seconds || 0 })
      hlsInstance.loadSource(previewSrc)
      hlsInstance.attachMedia(video)
      hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {})
      })
    } else {
      video.src = previewSrc
      video.play().catch(() => {})
    }

    return () => {
      hlsInstance?.destroy()
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [previewActive, previewSrc, item.position_seconds])

  useEffect(() => {
    if (!menuOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setMenuOpen(false)
    try {
      const res = await videoApi.toggleSave(item.id)
      toast.success(res?.saved ? 'Đã lưu video.' : 'Đã bỏ lưu video.')
    } catch (err) {
      console.error('Failed to save video:', err)
      toast.error('Không thể lưu video. Vui lòng đăng nhập và thử lại.')
    }
  }

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMenuOpen(false)
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/watch/${item.id}`
    navigator.clipboard?.writeText(url)
    toast.success('Đã sao chép liên kết video.')
  }

  return (
    <div
      className={`video-card ${compact ? 'video-card-compact' : ''}`}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onMouseEnter={handlePreviewEnter}
      onMouseLeave={handlePreviewLeave}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
    >
      <div className="thumb-wrap">
        <img src={item.image} alt={item.title} />
        {previewSrc && (
          <video
            ref={previewVideoRef}
            className={`thumb-preview-video${previewActive ? ' thumb-preview-visible' : ''}`}
            muted
            loop
            playsInline
            onLoadedMetadata={(e) => {
              const video = e.currentTarget
              if (Number.isFinite(video.duration)) {
                setPreviewDuration(video.duration)
                const position = item.completed ? 0 : item.position_seconds || 0
                if (position > 0 && position < video.duration) video.currentTime = position
              }
            }}
          />
        )}
        {item.duration && <span className="duration">{item.duration}</span>}
        {hasProgress && <>
          <div className="watch-progress-label">{item.completed ? 'Đã xem xong' : `Tiếp tục từ ${resumeTime}`}</div>
          {watchedPercent > 0 && <div className="watch-progress-track" role="progressbar" aria-label="Tiến độ đã xem" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(watchedPercent)}>
            <div className="watch-progress-fill" style={{ width: `${watchedPercent}%` }} />
          </div>}
        </>}
        {item.live && <LiveBadge />}
        <div className="video-card-menu" ref={menuRef}>
          <button
            type="button"
            aria-label="Tùy chọn video"
            className="video-card-menu-trigger"
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen((v) => !v)
            }}
          >
            <MoreVertical size={16} />
          </button>
          {menuOpen && (
            <div className="video-card-menu-dropdown">
              <button type="button" onClick={handleSave}>
                <Bookmark size={13} /> Lưu video
              </button>
              <button type="button" onClick={handleCopyLink}>
                <LinkIcon size={13} /> Sao chép liên kết
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="video-copy">
        <Avatar text={item.avatar} image={item.avatarUrl || item.avatar_url} />
        <span>
          <strong>{item.title}</strong>
          <small>{item.creator}</small>
          <small>
            {item.views} lượt xem · {item.time}
          </small>
        </span>
      </div>
    </div>
  )
}
