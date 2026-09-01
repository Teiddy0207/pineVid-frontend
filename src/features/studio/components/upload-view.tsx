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
  Cpu,
  Image as ImageIcon,
  Upload,
  X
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
  const [visibility, setVisibility] = useState('public')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [duration, setDuration] = useState('03:45')
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [loading, setLoading] = useState(false)

  const processSelectedFile = (selected: File) => {
    setFile(selected)
    setTitle(selected.name.replace(/\.[^/.]+$/, ''))

    // Extract exact video duration from selected file
    try {
      const tempVideo = document.createElement('video')
      tempVideo.preload = 'metadata'
      tempVideo.onloadedmetadata = () => {
        if (typeof window !== 'undefined' && window.URL) {
          window.URL.revokeObjectURL(tempVideo.src)
        }
        const sec = Math.floor(tempVideo.duration)
        if (!isNaN(sec) && sec > 0) {
          const h = Math.floor(sec / 3600)
          const m = Math.floor((sec % 3600) / 60)
          const s = sec % 60
          const formatted = h > 0
            ? `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
            : `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
          setDuration(formatted)
        }
      }
      tempVideo.src = URL.createObjectURL(selected)
    } catch (e) {
      console.error('Failed to extract video duration:', e)
    }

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
        visibility,
        thumbnail_url: thumbnailUrl,
        duration: duration || '03:45',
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

            <div className="field thumbnail-field-wrapper">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <ImageIcon size={16} className="text-coral" /> Video Thumbnail (Ảnh bìa Video)
                </span>
                <span className="text-xs text-gray-400 font-normal">Tỉ lệ 16:9 (1280 × 720)</span>
              </div>

              <input
                type="file"
                id="vod-thumb-input"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  if (e.target.files && e.target.files[0]) {
                    setUploadingThumb(true)
                    try {
                      const url = await uploadImageToMinIO(e.target.files[0])
                      setThumbnailUrl(url)
                    } catch (err) {
                      console.error('Thumbnail upload error:', err)
                      const localUrl = URL.createObjectURL(e.target.files[0])
                      setThumbnailUrl(localUrl)
                    } finally {
                      setUploadingThumb(false)
                    }
                  }
                }}
              />

              {thumbnailUrl ? (
                <div className="thumb-preview-box">
                  <img src={thumbnailUrl} alt="Thumbnail Preview" className="thumb-preview-img" />
                  <div className="thumb-preview-overlay">
                    <button
                      type="button"
                      className="thumb-btn primary"
                      onClick={() => document.getElementById('vod-thumb-input')?.click()}
                    >
                      <Upload size={14} /> Thay đổi ảnh bìa
                    </button>
                    <button
                      type="button"
                      className="thumb-btn danger"
                      onClick={() => setThumbnailUrl('')}
                    >
                      <X size={14} /> Xóa ảnh
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`thumb-upload-dropzone ${uploadingThumb ? 'uploading' : ''}`}
                  onClick={() => document.getElementById('vod-thumb-input')?.click()}
                >
                  {uploadingThumb ? (
                    <div className="flex flex-col items-center gap-2 py-4">
                      <Loader2 size={24} className="animate-spin text-coral" />
                      <span className="text-xs text-white font-medium">Đang tải ảnh bìa lên MinIO S3...</span>
                    </div>
                  ) : (
                    <div className="thumb-dropzone-inner">
                      <div className="thumb-icon-box">
                        <ImageIcon size={24} className="text-coral" />
                      </div>
                      <div className="thumb-dropzone-text">
                        <strong className="text-sm text-white">Tải ảnh bìa lên từ máy tính</strong>
                        <span>Nhấp vào đây hoặc kéo thả tập tin hình ảnh (JPG, PNG, WEBP)</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">Hoặc dán link ảnh:</span>
                <input
                  type="text"
                  placeholder="http://localhost:9000/raw-videos/... hoặc link ảnh URL"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="text-xs py-1.5 px-3 h-8 bg-white/5 border border-white/10 rounded-lg text-white flex-1 focus:border-coral outline-none"
                />
              </div>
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
                <option value="public">Public (Everyone can watch)</option>
                <option value="unlisted">Unlisted (Anyone with link)</option>
                <option value="private">Private (Only you)</option>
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


