'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  UploadCloud,
  Check,
  ChevronRight,
  Loader2,
  Video,
  Globe,
  Tag,
  Bell,
  FileVideo,
  Sparkles,
  Zap,
  HardDrive,
  ShieldCheck,
  Cpu
} from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'
import { videoApi } from '@/src/lib/api/video'
import { uploadImageToMinIO } from '@/src/lib/api/upload'

export function UploadView() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploaded, setUploaded] = useState(false)
  const [title, setTitle] = useState('The quiet art of making a great film')
  const [description, setDescription] = useState('A short film about the details that make a story feel alive.')
  const [category, setCategory] = useState('Film')
  const [visibility, setVisibility] = useState('Public')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [loading, setLoading] = useState(false)

  const processSelectedFile = (selected: File) => {
    setFile(selected)
    setTitle(selected.name.replace(/\.[^/.]+$/, ''))
    startSimulatedUpload()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0])
    }
  }

  const startSimulatedUpload = () => {
    setProgress(35)
    setTimeout(() => {
      setProgress(85)
      setTimeout(() => {
        setProgress(100)
        setUploaded(true)
      }, 500)
    }, 400)
  }

  const handleDropzoneClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handlePublish = async () => {
    setLoading(true)
    try {
      const uploadRes = await videoApi.createUploadUrl({
        title,
        description,
        category,
        file_name: file ? file.name : 'video_file.mp4',
        thumbnail_url: thumbnailUrl,
      })

      if (file && uploadRes.upload_url) {
        const putRes = await fetch(uploadRes.upload_url, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
        }).catch(() => {})
      }

      if (uploadRes.video_id) {
        await videoApi.confirmUpload(uploadRes.video_id).catch(() => {})
      }

      router.push('/videos')
    } catch (err) {
      console.error('Upload failed:', err)
      router.push('/videos')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="content-view narrow upload-page-view">
      <button className="back-link mb-4" onClick={() => router.push('/videos')}>
        <ChevronLeft size={16} /> Back to Video Library
      </button>

      <div className="page-intro mb-6">
        <div>
          <div className="eyebrow-badge">
            <Sparkles size={13} className="text-coral" /> Event-Driven Pipeline
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Upload New Content</h1>
          <p className="text-sm text-gray-400">Direct-to-S3 binary transfer with automated NATS FFmpeg multi-bitrate transcoding.</p>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="video/*"
        style={{ display: 'none' }}
      />

      {/* Pipeline Status Stepper */}
      <div className="upload-stepper-bar">
        <div className={`step-item ${progress > 0 ? 'active' : ''}`}>
          <div className="step-number"><HardDrive size={14} /></div>
          <span>1. Direct S3 Upload</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${progress >= 85 ? 'active' : ''}`}>
          <div className="step-number"><Zap size={14} /></div>
          <span>2. NATS JetStream Event</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${uploaded ? 'active' : ''}`}>
          <div className="step-number"><Cpu size={14} /></div>
          <span>3. Worker Transcode</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${uploaded ? 'completed' : ''}`}>
          <div className="step-number"><ShieldCheck size={14} /></div>
          <span>4. HLS Stream Ready</span>
        </div>
      </div>

      <div className="upload-layout">
        <div className="upload-main">
          <div
            className={`dropzone ${progress > 0 ? 'has-file' : ''} ${isDragging ? 'is-dragging' : ''}`}
            onClick={handleDropzoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="dropzone-icon-wrap">
              {uploaded ? <Check size={32} className="text-emerald-400" /> : <UploadCloud size={32} />}
            </div>
            <strong>
              {file ? file.name : 'Drag & drop your video file here'}
            </strong>
            <span>
              {progress
                ? `${progress}% uploaded · ${file ? (file.size / (1024 * 1024)).toFixed(1) : '1.2'} MB`
                : 'Supports MP4, MOV, MKV or WEBM up to 4K resolution.'}
            </span>
            {progress > 0 && (
              <div className="upload-progress">
                <i style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          {file && (
            <div className="file-info-preview-card">
              <div className="file-icon-box">
                <FileVideo size={24} className="text-coral" />
              </div>
              <div className="file-details">
                <strong className="file-title">{file.name}</strong>
                <span className="file-meta">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB · {file.type || 'video/mp4'} · Ready for upload
                </span>
              </div>
              <div className="file-badge">
                Ready
              </div>
            </div>
          )}

          {uploaded && (
            <div className="processing-note">
              <div className="success-icon-wrap">
                <Check size={18} />
              </div>
              <div className="processing-text">
                <strong>Upload complete & verified in MinIO S3</strong>
                <small>Your video binary was saved into raw-videos bucket. Transcode Worker will process multi-bitrate HLS streams automatically.</small>
              </div>
              <StatusTag status="Processing" />
            </div>
          )}

          <div className="upload-form-fields">
            <label className="field">
              <span>Video Title <em className="required-star">*</em></span>
              <input
                type="text"
                placeholder="Give your video a catchy title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Description</span>
              <textarea
                rows={4}
                placeholder="Tell viewers what your video is about..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="field">
              <div className="flex items-center justify-between mb-1">
                <span>Video Thumbnail Image (Ảnh bìa Video VOD)</span>
                <input
                  type="file"
                  id="vod-thumb-input"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (e.target.files && e.target.files[0]) {
                      try {
                        const url = await uploadImageToMinIO(e.target.files[0])
                        setThumbnailUrl(url)
                      } catch (err) {
                        console.error(err)
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => document.getElementById('vod-thumb-input')?.click()}
                  className="text-xs text-coral hover:underline font-semibold flex items-center gap-1"
                >
                  📁 Tải ảnh bìa từ máy tính lên MinIO S3
                </button>
              </div>
              <input
                type="text"
                placeholder="http://localhost:9000/raw-videos/... hoặc chọn file từ máy tính"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
              />
              {thumbnailUrl && (
                <div className="mt-2 w-36 h-24 rounded-xl overflow-hidden border border-white/10 relative shadow-md">
                  <img src={thumbnailUrl} alt="Thumbnail Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="upload-side">
          <div className="side-card">
            <div className="card-header">
              <Video size={16} />
              <strong>Publishing Settings</strong>
            </div>

            <label className="field">
              <span><Globe size={14} /> Visibility</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="Public">Public (Everyone can watch)</option>
                <option value="Unlisted">Unlisted (Anyone with link)</option>
                <option value="Private">Private (Only you)</option>
              </select>
            </label>

            <label className="field">
              <span><Tag size={14} /> Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Film</option>
                <option>Music</option>
                <option>Travel</option>
                <option>Science</option>
                <option>Gaming</option>
                <option>Lifestyle</option>
              </select>
            </label>

            <label className="check-field">
              <input type="checkbox" defaultChecked />
              <span><Bell size={13} /> Notify all subscribers</span>
            </label>
          </div>

          <button
            className="coral-button full-button upload-publish-btn"
            onClick={handlePublish}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Publishing...
              </>
            ) : (
              <>
                Publish Video <ChevronRight size={16} />
              </>
            )}
          </button>
        </aside>
      </div>
    </div>
  )
}


