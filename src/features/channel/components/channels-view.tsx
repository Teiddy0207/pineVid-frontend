'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users } from 'lucide-react'
import { channels, liveStreams } from '@/src/lib/mock-data'
import { Avatar } from '@/src/components/common/avatar'
import { LiveBadge } from '@/src/components/common/live-badge'

export function ChannelsView() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const categories = ['All', 'Gaming', 'Science', 'Music', 'Travel', 'Film']

  const filteredChannels = selectedCategory === 'All' 
    ? channels 
    : channels.filter((c) => c.category === selectedCategory || (selectedCategory === 'Science' && c.name.includes('Luna')))

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">The people behind the streams</p>
          <h1>Channels</h1>
          <p>Find your next favorite creator.</p>
        </div>
      </div>

      <div className="category-filter-pills" style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '24px' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '7px 16px',
              borderRadius: '20px',
              border: '1px solid ' + (selectedCategory === cat ? '#ff4757' : 'var(--border)'),
              background: selectedCategory === cat ? 'rgba(255,71,87,0.15)' : 'var(--muted)',
              color: selectedCategory === cat ? '#ffffff' : 'var(--muted-foreground)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="channel-grid">
        {filteredChannels.map((channel) => (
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
