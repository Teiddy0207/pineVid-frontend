'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Radio } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { LiveBadge } from '@/src/components/common/live-badge'
import { livestreamApi } from '@/src/lib/api/livestream'
import { ChannelItem } from '@/src/types'
import { formatViews } from '@/src/lib/utils/format'

export function ChannelsView() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [channelList, setChannelList] = useState<ChannelItem[]>([])
  const categories = ['All', 'Gaming', 'Science', 'Music', 'Travel', 'Film', 'Lifestyle']

  const fetchChannels = useCallback(() => {
    return livestreamApi
      .getActiveStreams(1, 20)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const fetchedChannels: ChannelItem[] = res.data.map((item, idx) => {
            const channelName = item.streamer?.name || `Streamer #${idx + 1}`
            return {
              id: item.id,
              name: channelName,
              handle: `@${channelName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
              avatar: channelName.slice(0, 2).toUpperCase(),
              followers: formatViews(item.streamer?.followers_count),
              live: item.is_live,
              category: item.category || 'General',
              color: ['coral', 'cyan', 'emerald', 'rose'][idx % 4],
            }
          })

          setChannelList(fetchedChannels)
        } else {
          setChannelList([])
        }
      })
      .catch((err) => console.error('Failed to load active channels from DB:', err))
  }, [])

  useEffect(() => {
    fetchChannels()
    // The empty-state copy on this page promises the list updates on its
    // own once a streamer goes live — make that actually true instead of
    // requiring a manual refresh.
    const interval = setInterval(fetchChannels, 20000)
    return () => clearInterval(interval)
  }, [fetchChannels])

  const filteredChannels = selectedCategory === 'All' 
    ? channelList 
    : channelList.filter((c) => c.category === selectedCategory)

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Những người đứng sau các buổi live</p>
          <h1>Kênh</h1>
          <p>Tìm nhà sáng tạo yêu thích tiếp theo của bạn.</p>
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
            {cat === 'All' ? 'Tất cả' : cat}
          </button>
        ))}
      </div>

      {filteredChannels.length > 0 ? (
        <div className="channel-grid">
          {filteredChannels.map((channel) => (
            <article className="channel-card" key={channel.id}>
              <div className={`channel-cover cover-${channel.color}`} />
              <div className="channel-body">
                <Avatar text={channel.avatar} size="large" />
                <div className="channel-main">
                  <div>
                    <h3>{channel.name}</h3>
                    <p>{channel.handle}</p>
                  </div>
                  {channel.live ? <LiveBadge /> : <span className="offline-label">Ngoại tuyến</span>}
                </div>
                <div className="channel-foot">
                  <span>
                    <Users size={14} /> {channel.followers} người theo dõi
                  </span>
                  <button
                    className="outline-small"
                    onClick={() => router.push(`/live/${channel.id}`)}
                  >
                    {channel.live ? 'Xem trực tiếp' : 'Xem kênh'}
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
            Bắt đầu Live ngay
          </button>
        </div>
      )}
    </div>
  )
}
