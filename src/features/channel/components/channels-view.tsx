'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, Users } from 'lucide-react'
import { channels, liveStreams } from '@/src/lib/mock-data'
import { Avatar } from '@/src/components/common/avatar'
import { LiveBadge } from '@/src/components/common/live-badge'

export function ChannelsView() {
  const router = useRouter()

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">The people behind the streams</p>
          <h1>Channels</h1>
          <p>Find your next favorite creator.</p>
        </div>
        <button className="filter-button">
          All categories <ChevronDown size={15} />
        </button>
      </div>

      <div className="channel-grid">
        {channels.map((channel) => (
          <article className="channel-card" key={channel.name}>
            <div className={`channel-cover cover-${channel.color}`} />
            <div className="channel-body">
              <Avatar text={channel.avatar} size="large" />
              <div className="channel-main">
                <div>
                  <h3>
                    {channel.name} <span className="verified">✓</span>
                  </h3>
                  <p>{channel.handle}</p>
                </div>
                {channel.live ? <LiveBadge /> : <span className="offline-label">Offline</span>}
              </div>
              <div className="channel-foot">
                <span>
                  <Users size={14} /> {channel.followers} followers
                </span>
                <button
                  className="outline-small"
                  onClick={() => {
                    if (channel.live) {
                      const stream = liveStreams.find((v) => v.creator === channel.name) ?? liveStreams[0]
                      router.push(`/watch/${stream.id}`)
                    }
                  }}
                >
                  {channel.live ? 'Watch live' : 'View channel'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
