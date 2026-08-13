import React from 'react'
import { VideoItem } from '@/src/types'
import { Avatar } from './avatar'
import { LiveBadge } from './live-badge'

interface VideoCardProps {
  item: VideoItem
  onClick: () => void
  compact?: boolean
}

export function VideoCard({ item, onClick, compact = false }: VideoCardProps) {
  return (
    <button
      className={`video-card ${compact ? 'video-card-compact' : ''}`}
      onClick={onClick}
    >
      <div className="thumb-wrap">
        <img src={item.image} alt={item.title} />
        <span className="duration">{item.duration}</span>
        {item.live && <LiveBadge />}
      </div>
      <div className="video-copy">
        <Avatar text={item.avatar} image={item.avatarUrl || item.avatar_url} />
        <span>
          <strong>{item.title}</strong>
          <small>
            {item.creator} <span className="verified">✓</span>
          </small>
          <small>
            {item.views} views · {item.time}
          </small>
        </span>
      </div>
    </button>
  )
}
