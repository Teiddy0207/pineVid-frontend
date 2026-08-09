'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Radio, UploadCloud, ChevronRight, Eye, MoreHorizontal, Film } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'

export function StreamerDashboard() {
  const router = useRouter()
  const [recentVideos, setRecentVideos] = useState<BackendVideoResponse[]>([])

  useEffect(() => {
    videoApi
      .getPublicVideos(1, 5)
      .then((res) => {
        if (res.data) {
          setRecentVideos(res.data)
        }
      })
      .catch((err) => console.error('Failed to fetch streamer videos:', err))
  }, [])

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Streamer studio</p>
          <h1>Good morning, Creator</h1>
          <p>Here&apos;s how your channel is doing.</p>
        </div>
        <button className="coral-button" onClick={() => router.push('/live')}>
          <Radio size={16} /> Go live
        </button>
      </div>

      <div className="stat-grid">
        <div>
          <small>Total videos</small>
          <strong>{recentVideos.length}</strong>
          <span>Published videos</span>
        </div>
        <div>
          <small>Total views</small>
          <strong>{recentVideos.reduce((acc, v) => acc + (v.views || 0), 0)}</strong>
          <span>Realtime aggregated</span>
        </div>
        <div>
          <small>Watch time</small>
          <strong>--</strong>
          <span>Analytics active</span>
        </div>
        <div>
          <small>Avg. viewers</small>
          <strong>--</strong>
          <span>Live metrics</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="studio-panel chart-studio">
          <SectionTitle
            eyebrow="Channel analytics"
            title="Audience overview"
            action="Last 30 days"
          />
          <div className="analytics-total">
            <strong>{recentVideos.reduce((acc, v) => acc + (v.views || 0), 0)}</strong>
            <span>
              total views
            </span>
          </div>
          <div className="analytics-chart">
            <div className="chart-lines">
              <i />
              <i />
              <i />
              <i />
            </div>
            <svg viewBox="0 0 700 160" preserveAspectRatio="none">
              <path d="M0 128 C40 120 45 105 90 110 S140 96 180 104 S225 72 270 83 S320 58 365 70 S410 86 455 52 S500 62 540 40 S600 52 650 22 S680 28 700 12" />
            </svg>
            <div className="chart-labels">
              <span>Day 1</span>
              <span>Day 7</span>
              <span>Day 14</span>
              <span>Day 21</span>
              <span>Today</span>
            </div>
          </div>
        </section>

        <section className="studio-panel quick-actions">
          <SectionTitle eyebrow="Shortcuts" title="Create something" />
          <button onClick={() => router.push('/upload')}>
            <UploadCloud size={20} />
            <span>
              <strong>Upload a video</strong>
              <small>Share your latest work</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button onClick={() => router.push('/live')}>
            <Radio size={20} />
            <span>
              <strong>Set up a livestream</strong>
              <small>Configure OBS Studio</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </section>
      </div>

      <section className="studio-panel jobs-panel">
        <SectionTitle
          eyebrow="Content pipeline"
          title="Your videos"
          action="Manage all"
          onActionClick={() => router.push('/videos')}
        />
        <div className="job-list">
          {recentVideos.length > 0 ? (
            recentVideos.map((v) => (
              <div className="job-row" key={v.id}>
                <div className="job-thumb">
                  <img
                    src={v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80'}
                    alt={v.title}
                  />
                  <span>{v.duration || '12:00'}</span>
                </div>
                <div className="job-title">
                  <strong>{v.title}</strong>
                  <small>
                    Uploaded {v.created_at ? new Date(v.created_at).toLocaleDateString() : 'recently'}
                  </small>
                </div>
                <StatusTag status="Complete" />
                <span className="job-views">
                  <Eye size={14} /> {v.views || 0}
                </span>
                <button aria-label="More options">
                  <MoreHorizontal size={18} />
                </button>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-zinc-400">
              Chưa có video nào trong Studio Library. Hãy bấm &quot;Upload a video&quot; để tải video đầu tiên.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
