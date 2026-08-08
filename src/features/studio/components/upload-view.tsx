'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, UploadCloud, Check, ChevronRight } from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi } from '@/src/lib/api/video'

export function UploadView() {
  const router = useRouter()
  const [progress, setProgress] = useState(0)
  const [uploaded, setUploaded] = useState(false)
  const [title, setTitle] = useState('The quiet art of making a great film')
  const [description, setDescription] = useState('A short film about the details that make a story feel alive.')
  const [category, setCategory] = useState('Film')
  const [loading, setLoading] = useState(false)

  const handleUpload = () => {
    if (!progress) {
      setProgress(72)
      setTimeout(() => {
        setProgress(100)
        setUploaded(true)
      }, 1200)
    }
  }

  const handlePublish = async () => {
    setLoading(true)
    try {
      const uploadRes = await videoApi.createUploadUrl({
        title,
        description,
        category,
        file_name: 'video_file.mp4',
      })

      await videoApi.confirmUpload(uploadRes.video_id)
      await videoApi.publishVideo(uploadRes.video_id)

      router.push('/videos')
    } catch (err) {
      console.error('Failed to publish video:', err)
      alert('Failed to publish video to backend.')
    } finally {
      setLoading(false)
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
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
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
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Film</option>
                <option>Music</option>
                <option>Travel</option>
                <option>Science</option>
                <option>Gaming</option>
              </select>
            </label>
            <label className="check-field">
              <input type="checkbox" defaultChecked /> Notify my followers
            </label>
          </div>

          <button
            className="coral-button full-button"
            onClick={handlePublish}
            disabled={loading}
          >
            {loading ? 'Publishing...' : 'Publish video'} <ChevronRight size={16} />
          </button>
        </aside>
      </div>
    </div>
  )
}
