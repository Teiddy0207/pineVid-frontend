'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, ChevronDown, Eye, Edit3, MoreHorizontal } from 'lucide-react'
import { videos as mockVideos, images } from '@/src/lib/mock-data'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi, BackendVideoResponse } from '@/src/lib/api/video'

export function VideosView() {
  const router = useRouter()
  const [studioVideos, setStudioVideos] = useState<any[]>(mockVideos)

  useEffect(() => {
    videoApi
      .getStudioVideos(1, 10)
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped = res.data.map((v: BackendVideoResponse) => ({
            id: v.id,
            title: v.title,
            category: v.category || 'General',
            image: v.thumbnail_url || images.space,
            duration: v.duration || '00:00',
            time: new Date(v.created_at).toLocaleDateString(),
            status: v.status.charAt(0).toUpperCase() + v.status.slice(1),
            views: `${v.views} views`,
          }))
          setStudioVideos(mapped)
        }
      })
      .catch((err) => console.error('Failed to fetch studio videos:', err))
  }, [])

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Streamer studio</p>
          <h1>Your videos</h1>
          <p>Manage everything you&apos;ve published.</p>
        </div>
        <button className="coral-button" onClick={() => router.push('/upload')}>
          <Plus size={16} /> Upload video
        </button>
      </div>

      <div className="studio-panel jobs-panel">
        <div className="video-manager-head">
          <div className="manager-tabs">
            <button className="active">
              All videos <span>{studioVideos.length}</span>
            </button>
            <button>
              Published <span>{studioVideos.filter(v => v.status === 'Complete').length}</span>
            </button>
            <button>
              Processing <span>{studioVideos.filter(v => v.status === 'Processing').length}</span>
            </button>
          </div>
          <button className="filter-button">
            Sort: Newest <ChevronDown size={15} />
          </button>
        </div>

        <div className="job-list">
          {studioVideos.map((v) => (
            <div className="job-row" key={v.id}>
              <div className="job-thumb">
                <img src={v.image} alt="" />
                <span>{v.duration}</span>
              </div>
              <div className="job-title">
                <strong>{v.title}</strong>
                <small>
                  {v.category} · Uploaded {v.time}
                </small>
              </div>
              <StatusTag status={v.status || 'Complete'} />
              <span className="job-views">
                <Eye size={14} /> {v.views}
              </span>
              <button aria-label="Edit video">
                <Edit3 size={16} />
              </button>
              <button aria-label="More options">
                <MoreHorizontal size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
