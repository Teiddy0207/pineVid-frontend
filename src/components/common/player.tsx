import React from 'react'
import { VideoItem } from '@/src/types'
import { LiveBadge } from './live-badge'
import {
  Play, Eye, MoreHorizontal, ChevronDown, Settings, Grid2X2, Clapperboard
} from 'lucide-react'

function VolumeIcon() {
  return (
    <span className="volume-icon">
      <span />
      <span />
      <span />
    </span>
  )
}

export function Player({ item }: { item: VideoItem }) {
  return (
    <div className="player">
      <img src={item.image} alt="Video player preview" />
      <div className="player-shade" />
      <div className="player-center">
        <button className="play-button" aria-label="Play video">
          <Play size={26} fill="currentColor" />
        </button>
      </div>
      <div className="player-top">
        <LiveBadge />
        <span>
          <Eye size={14} /> {item.viewers ?? item.views} watching
        </span>
        <button aria-label="More options">
          <MoreHorizontal size={18} />
        </button>
      </div>
      <div className="player-controls">
        <div className="progress">
          <i />
        </div>
        <div className="controls-row">
          <button aria-label="Play/Pause">
            <Play size={17} fill="currentColor" />
          </button>
          <button aria-label="Volume">
            <VolumeIcon />
          </button>
          <span>01:12:48 / {item.duration}</span>
          <span className="controls-spacer" />
          <button>
            1080p <ChevronDown size={13} />
          </button>
          <button aria-label="Settings">
            <Settings size={16} />
          </button>
          <button aria-label="Layout mode">
            <Grid2X2 size={16} />
          </button>
          <button aria-label="Theater mode">
            <Clapperboard size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
