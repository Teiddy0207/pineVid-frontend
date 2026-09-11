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
import { useToast } from '@/src/components/common/toast-provider'

// Uploads a file to a presigned URL with real byte-level progress, via
// XMLHttpRequest (fetch() has no upload progress event). Rejects on any
// non-2xx status or network error instead of swallowing it.
function uploadWithProgress(url: string, file: File, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(`Upload failed with status ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Network error while uploading file'))
    xhr.send(file)
  })
}

export function UploadView() {
  const router = useRouter()
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploaded, setUploaded] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Film')
  const [visibility, setVisibility] = useState('public')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [duration, setDuration] = useState('')
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [loading, setLoading] = useState(false)

  const processSelectedFile = (selected: File) => {
    setFile(selected)
    setProgress(0)
    setUploaded(false)
    if (!title) setTitle(selected.name.replace(/\.[^/.]+$/, ''))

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

  const handleDropzoneClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handlePublish = async () => {
    if (!file) {
      toast.error('Vui lòng chọn file video trước khi đăng.')
      return
    }
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề video.')
      return
    }

    setLoading(true)
    setProgress(0)
    setUploaded(false)
    try {
      const uploadRes = await videoApi.createUploadUrl({
        title,
        description,
        category,
        file_name: file.name,
        visibility,
        thumbnail_url: thumbnailUrl,
        duration: duration || undefined,
      })

      if (!uploadRes.upload_url || !uploadRes.video_id) {
        throw new Error('Server did not return a valid upload target')
      }

      await uploadWithProgress(uploadRes.upload_url, file, setProgress)
      setUploaded(true)

      await videoApi.confirmUpload(uploadRes.video_id)

      toast.success('Đã tải video lên thành công! Đang chuyển đến Video Library...')
      router.push('/videos')
    } catch (err: any) {
      console.error('Upload failed:', err)
      toast.error('Tải video lên thất bại. Vui lòng kiểm tra kết nối và thử lại.')
      // Deliberately stay on this page with the form intact so the user can
      // retry without re-filling everything or losing the selected file.
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="content-view narrow upload-page-view">
      <button className="back-link mb-4" onClick={() => router.push('/videos')}>
        <ChevronLeft size={16} /> Quay lại Thư viện video
      </button>

      <div className="page-intro mb-6">
        <div>
          <div className="eyebrow-badge">
            <Sparkles size={13} className="text-coral" /> Pipeline hướng sự kiện
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Tải nội dung mới lên</h1>
          <p className="text-sm text-gray-400">Truyền dữ liệu trực tiếp lên S3, tự động chuyển mã đa bitrate bằng NATS và FFmpeg.</p>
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
        <div className={`step-item ${loading ? 'active' : ''}`}>
          <div className="step-number"><HardDrive size={14} /></div>
          <span>1. Tải trực tiếp lên S3</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${uploaded ? 'active' : ''}`}>
          <div className="step-number"><Zap size={14} /></div>
          <span>2. Sự kiện NATS JetStream</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${uploaded ? 'active' : ''}`}>
          <div className="step-number"><Cpu size={14} /></div>
          <span>3. Worker chuyển mã</span>
        </div>
        <div className="step-arrow"><ChevronRight size={14} /></div>
        <div className={`step-item ${uploaded ? 'completed' : ''}`}>
          <div className="step-number"><ShieldCheck size={14} /></div>
          <span>4. Sẵn sàng HLS Stream</span>
        </div>
      </div>

      <div className="upload-layout">
        <div className="upload-main">
          <div
            className={`dropzone ${file ? 'has-file' : ''} ${isDragging ? 'is-dragging' : ''}`}
            onClick={handleDropzoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="dropzone-icon-wrap">
              {uploaded ? <Check size={32} className="text-emerald-400" /> : <UploadCloud size={32} />}
            </div>
            <strong>
              {file ? file.name : 'Kéo & thả tệp video vào đây'}
            </strong>
            <span>
              {loading
                ? `${progress}% đã tải lên · ${file ? (file.size / (1024 * 1024)).toFixed(1) : '0'} MB`
                : file
                ? `${(file.size / (1024 * 1024)).toFixed(1)} MB · Sẵn sàng — điền thông tin và nhấn Đăng`
                : 'Hỗ trợ định dạng MP4, MOV, MKV hoặc WEBM lên đến độ phân giải 4K.'}
            </span>
            {loading && (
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
                  {(file.size / (1024 * 1024)).toFixed(2)} MB · {file.type || 'video/mp4'} · Sẵn sàng để tải lên
                </span>
              </div>
              <div className="file-badge">
                Sẵn sàng
              </div>
            </div>
          )}

          {uploaded && (
            <div className="processing-note">
              <div className="success-icon-wrap">
                <Check size={18} />
              </div>
              <div className="processing-text">
                <strong>Tải lên hoàn tất & đã xác minh trong MinIO S3</strong>
                <small>Tệp video của bạn đã được lưu vào bucket raw-videos. Worker chuyển mã sẽ tự động xử lý các luồng HLS đa bitrate.</small>
              </div>
              <StatusTag status="Processing" />
            </div>
          )}

          <div className="upload-form-fields">
            <label className="field">
              <span>Tiêu đề video <em className="required-star">*</em></span>
              <input
                type="text"
                placeholder="Đặt một tiêu đề thu hút cho video của bạn..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Mô tả</span>
              <textarea
                rows={4}
                placeholder="Cho người xem biết video của bạn nói về điều gì..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="field thumbnail-field-wrapper">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <ImageIcon size={16} className="text-coral" /> Ảnh bìa video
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
              <strong>Cài đặt đăng tải</strong>
            </div>

            <label className="field">
              <span><Globe size={14} /> Quyền riêng tư</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="public">Công khai (Mọi người đều xem được)</option>
                <option value="unlisted">Không công khai (Ai có link cũng xem được)</option>
                <option value="private">Riêng tư (Chỉ mình bạn)</option>
              </select>
            </label>

            <label className="field">
              <span><Tag size={14} /> Danh mục</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Film">Phim</option>
                <option value="Music">Âm nhạc</option>
                <option value="Travel">Du lịch</option>
                <option value="Science">Khoa học</option>
                <option value="Gaming">Trò chơi</option>
                <option value="Lifestyle">Phong cách sống</option>
              </select>
            </label>

            <label className="check-field">
              <input type="checkbox" defaultChecked />
              <span><Bell size={13} /> Thông báo cho tất cả người theo dõi</span>
            </label>
          </div>

          <button
            className="coral-button full-button upload-publish-btn"
            onClick={handlePublish}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Đang đăng...
              </>
            ) : (
              <>
                Đăng video <ChevronRight size={16} />
              </>
            )}
          </button>
        </aside>
      </div>
    </div>
  )
}


