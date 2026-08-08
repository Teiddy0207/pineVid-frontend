'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, ChevronDown, Eye, Edit3, MoreHorizontal } from 'lucide-react'
import { videos } from '@/src/lib/mock-data'
import { StatusTag } from '@/src/components/common/status-tag'

export function VideosView() {
  const router = useRouter()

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
              All videos <span>12</span>
            </button>
            <button>
              Published <span>9</span>
            </button>
            <button>
              Processing <span>3</span>
            </button>
          </div>
          <button className="filter-button">
            Sort: Newest <ChevronDown size={15} />
          </button>
        </div>

        <div className="job-list">
          {videos.map((v) => (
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
              <StatusTag status="Complete" />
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
