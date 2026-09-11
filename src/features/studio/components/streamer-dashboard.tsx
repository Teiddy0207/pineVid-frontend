'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Radio, UploadCloud, ChevronRight, Eye, MoreHorizontal, BarChart3 } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'
import { formatViews, formatRelativeTime } from '@/src/lib/utils/format'

export function StreamerDashboard() {
  const router = useRouter()
  const [recentVideos, setRecentVideos] = useState<BackendVideoResponse[]>([])
  const [totalVideos, setTotalVideos] = useState(0)

  useEffect(() => {
    videoApi
      .getStudioVideos(1, 5)
      .then((res) => {
        if (res.data) setRecentVideos(res.data)
        if (res.pagination) setTotalVideos(res.pagination.total_items)
      })
      .catch((err) => console.error('Failed to fetch streamer videos:', err))
  }, [])

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Studio streamer</p>
          <h1>Chào buổi sáng, Nhà sáng tạo</h1>
          <p>Đây là tình hình kênh của bạn.</p>
        </div>
        <button className="coral-button" onClick={() => router.push('/live')}>
          <Radio size={16} /> Phát trực tiếp
        </button>
      </div>

      <div className="stat-grid">
        <div>
          <small>Tổng số video</small>
          <strong>{totalVideos}</strong>
          <span>Toàn bộ Studio Library</span>
        </div>
        <div>
          <small>Tổng lượt xem</small>
          <strong>{formatViews(recentVideos.reduce((acc, v) => acc + (v.views || 0), 0))}</strong>
          <span>5 video gần nhất</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="studio-panel chart-studio">
          <SectionTitle eyebrow="Phân tích kênh" title="Tổng quan khán giả" />
          <div className="analytics-total">
            <strong>{formatViews(recentVideos.reduce((acc, v) => acc + (v.views || 0), 0))}</strong>
            <span>tổng lượt xem (5 video gần nhất)</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center border border-dashed border-white/10 rounded-xl mt-2">
            <BarChart3 size={28} className="text-zinc-600" />
            <p className="text-xs text-zinc-400 max-w-xs">
              Biểu đồ xem theo thời gian và watch time chi tiết chưa khả dụng — tính năng phân tích nâng cao đang được phát triển.
            </p>
          </div>
        </section>

        <section className="studio-panel quick-actions">
          <SectionTitle eyebrow="Lối tắt" title="Tạo nội dung mới" />
          <button onClick={() => router.push('/upload')}>
            <UploadCloud size={20} />
            <span>
              <strong>Tải video lên</strong>
              <small>Chia sẻ tác phẩm mới nhất của bạn</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button onClick={() => router.push('/live')}>
            <Radio size={20} />
            <span>
              <strong>Thiết lập livestream</strong>
              <small>Cấu hình OBS Studio</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </section>
      </div>

      <section className="studio-panel jobs-panel">
        <SectionTitle
          eyebrow="Quy trình nội dung"
          title="Video của bạn"
          action="Quản lý tất cả"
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
                    Đã tải lên {formatRelativeTime(v.created_at)}
                  </small>
                </div>
                <StatusTag status={v.status || 'pending'} />
                <span className="job-views">
                  <Eye size={14} /> {formatViews(v.views)}
                </span>
                <button aria-label="Tùy chọn khác" onClick={() => router.push('/videos')}>
                  <MoreHorizontal size={18} />
                </button>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-zinc-400">
              Chưa có video nào trong Studio Library. Hãy bấm &quot;Tải video lên&quot; để tải video đầu tiên.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
