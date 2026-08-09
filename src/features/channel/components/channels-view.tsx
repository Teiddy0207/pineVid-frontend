'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Radio } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { LiveBadge } from '@/src/components/common/live-badge'
import { livestreamApi } from '@/src/lib/api/livestream'
import { ChannelItem } from '@/src/types'

export function ChannelsView() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [channelList, setChannelList] = useState<ChannelItem[]>([])
  const [streamIdMap, setStreamIdMap] = useState<Record<string, string>>({})
  const categories = ['All', 'Gaming', 'Science', 'Music', 'Travel', 'Film']

  useEffect(() => {
    livestreamApi
      .getActiveStreams(1, 20)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const idMap: Record<string, string> = {}
          const fetchedChannels: ChannelItem[] = res.data.map((item, idx) => {
            const channelName = item.user_id ? (item.user_id.startsWith('usr_') ? `Streamer #${item.user_id.slice(-4)}` : item.user_id) : `Streamer #${idx + 1}`
            idMap[channelName] = item.id
            return {
              name: channelName,
              handle: `@${channelName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
              avatar: channelName.slice(0, 2).toUpperCase(),
              followers: `${(item.viewers_count || 0) * 3 + 120}`,
              live: item.is_live,
              category: item.category || 'General',
              color: ['coral', 'cyan', 'emerald', 'rose'][idx % 4],
            }
          })

          setChannelList(fetchedChannels)
          setStreamIdMap(idMap)
        }
      })
      .catch((err) => console.error('Failed to load active channels from DB:', err))
  }, [])

  const filteredChannels = selectedCategory === 'All' 
    ? channelList 
    : channelList.filter((c) => c.category === selectedCategory)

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

      {filteredChannels.length > 0 ? (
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
                      const targetId = streamIdMap[channel.name] || '1'
                      router.push(`/live/${targetId}`)
                    }}
                  >
                    {channel.live ? 'Watch live' : 'View channel'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center my-6">
          <Radio size={40} className="text-zinc-500 mb-3 animate-pulse" />
          <h3 className="text-white font-semibold mb-1 text-base">Chưa có kênh Streamer nào trực tuyến</h3>
          <p className="text-xs text-zinc-400 max-w-sm mb-4">
            Danh sách kênh sẽ tự động được cập nhật khi Streamer bắt đầu luồng phát sóng.
          </p>
          <button
            onClick={() => router.push('/live')}
            className="coral-button px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-coral to-rose-500 text-white"
          >
            Go Live Ngay
          </button>
        </div>
      )}
    </div>
  )
}
