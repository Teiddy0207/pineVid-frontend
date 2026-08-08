'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Radio, UploadCloud, ChevronRight, Eye, MoreHorizontal } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { StatusTag } from '@/src/components/common/status-tag'
import { images } from '@/src/lib/mock-data'

export function StreamerDashboard() {
  const router = useRouter()

  return (
    <div className="content-view">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Streamer studio</p>
          <h1>Good morning, Nguyen</h1>
          <p>Here&apos;s how your channel is doing.</p>
        </div>
        <button className="coral-button" onClick={() => router.push('/live')}>
          <Radio size={16} /> Go live
        </button>
      </div>

      <div className="stat-grid">
        <div>
          <small>Total views</small>
          <strong>1.28M</strong>
          <span>↗ 18.4% this month</span>
        </div>
        <div>
          <small>Followers</small>
          <strong>42,891</strong>
          <span>↗ 8.2% this month</span>
        </div>
        <div>
          <small>Watch time</small>
          <strong>8,492h</strong>
          <span>↗ 12.1% this month</span>
        </div>
        <div>
          <small>Avg. viewers</small>
          <strong>2,804</strong>
          <span>↗ 4.6% this month</span>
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
            <strong>184,290</strong>
            <span>
              views <b>+18.4%</b>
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
              <span>May 8</span>
              <span>May 15</span>
              <span>May 22</span>
              <span>May 29</span>
              <span>Jun 7</span>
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
          {[
            ['The quiet art of making a great film', '18:42', 'Complete', '182K'],
            ['Blue hours: a film from the coast', '08:31', 'Transcoding', '—'],
            ['Making a home for creativity', '22:08', 'Queued', '—'],
          ].map(([title, dur, status, views]) => (
            <div className="job-row" key={title}>
              <div className="job-thumb">
                <img
                  src={status === 'Complete' ? images.camera : images.ocean}
                  alt=""
                />
                <span>{dur}</span>
              </div>
              <div className="job-title">
                <strong>{title}</strong>
                <small>
                  Uploaded {status === 'Complete' ? '2 hours' : 'just now'} ago
                </small>
              </div>
              <StatusTag status={status} />
              <span className="job-views">
                <Eye size={14} /> {views}
              </span>
              <button aria-label="More options">
                <MoreHorizontal size={18} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
