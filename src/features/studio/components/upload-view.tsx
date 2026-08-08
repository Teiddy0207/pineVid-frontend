'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, UploadCloud, Check, ChevronRight } from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'

export function UploadView() {
  const router = useRouter()
  const [progress, setProgress] = useState(0)
  const [uploaded, setUploaded] = useState(false)

  const handleUpload = () => {
    if (!progress) {
      setProgress(72)
      setTimeout(() => {
        setProgress(100)
        setUploaded(true)
      }, 1200)
    }
  }

  return (
    <div className="content-view narrow">
      <button className="back-link" onClick={() => router.push('/dashboard')}>
        <ChevronLeft size={16} /> Back to studio
      </button>

      <div className="page-intro">
        <div>
          <p className="eyebrow">Content pipeline</p>
          <h1>Upload a video</h1>
          <p>Share something new with your audience.</p>
        </div>
      </div>

      <div className="upload-layout">
        <div className="upload-main">
          <div
            className={`dropzone ${progress > 0 ? 'has-file' : ''}`}
            onClick={handleUpload}
          >
            <UploadCloud size={30} />
            <strong>
              {progress ? 'the-quiet-art.mp4' : 'Drop your video here'}
            </strong>
            <span>
              {progress
                ? `${progress}% uploaded · 1.2 GB of 1.6 GB`
                : 'or click to browse from your computer'}
            </span>
            {progress > 0 && (
              <div className="upload-progress">
                <i style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          {uploaded && (
            <div className="processing-note">
              <Check size={17} />
              <span>
                <strong>Upload complete</strong>
                <small>Your video is now being transcoded in the background.</small>
              </span>
              <StatusTag status="Transcoding" />
            </div>
          )}

          <label className="field">
            Title
            <input defaultValue="The quiet art of making a great film" />
          </label>
          <label className="field">
            Description
            <textarea defaultValue="A short film about the details that make a story feel alive." />
          </label>
        </div>

        <aside className="upload-side">
          <div className="side-card">
            <strong>Publishing settings</strong>
            <label className="field">
              Visibility
              <select defaultValue="Public">
                <option>Public</option>
                <option>Unlisted</option>
                <option>Private</option>
              </select>
            </label>
            <label className="field">
              Category
              <select defaultValue="Film">
                <option>Film</option>
                <option>Music</option>
                <option>Travel</option>
              </select>
            </label>
            <label className="check-field">
              <input type="checkbox" defaultChecked /> Notify my followers
            </label>
          </div>

          <button
            className="coral-button full-button"
            onClick={() => router.push('/videos')}
          >
            Publish video <ChevronRight size={16} />
          </button>
        </aside>
      </div>
    </div>
  )
}
