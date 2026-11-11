'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Cropper from 'react-easy-crop'
import {
  Crop,
  ZoomIn,
  ZoomOut,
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
  Image as ImageIcon,
  Upload,
  X
} from 'lucide-react'
import { StatusTag } from '@/src/components/common/status-tag'
import { getAuthToken } from '@/src/lib/api/client'
import { videoApi } from '@/src/lib/api/video'
import { uploadImageToMinIO, uploadFileWithProgress } from '@/src/lib/api/upload'
import { getCroppedImg, Area } from '@/src/lib/utils/crop-image'
import { useToast } from '@/src/components/common/toast-provider'

const THUMB_ASPECT = 16 / 9
const THUMB_OUTPUT_WIDTH = 1280

export function UploadView() {
  const router = useRouter()
  const toast = useToast()
  const submittingRef = useRef(false)
  const uploadSession = useRef<{ file: File; videoId: string; url: string; uploaded: boolean } | null>(null)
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

  // Thumbnail cropper: the original local image is kept (thumbSource) so the
  // creator can reopen the cropper and re-frame it after uploading.
  const [thumbSource, setThumbSource] = useState<string | null>(null)
  const [cropperOpen, setCropperOpen] = useState(false)
  const [thumbCrop, setThumbCrop] = useState({ x: 0, y: 0 })
  const [thumbZoom, setThumbZoom] = useState(1)
  const [thumbCropArea, setThumbCropArea] = useState<Area | null>(null)
  const [isDraggingThumb, setIsDraggingThumb] = useState(false)

  useEffect(() => {
    return () => {
      if (thumbSource) URL.revokeObjectURL(thumbSource)
    }
  }, [thumbSource])

  const openThumbCropper = (image: File) => {
    if (!image.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).')
      return
    }
    setThumbSource(URL.createObjectURL(image))
    setThumbCrop({ x: 0, y: 0 })
    setThumbZoom(1)
    setCropperOpen(true)
  }

  const handleApplyThumbCrop = async () => {
    if (!thumbSource || !thumbCropArea) return
    setUploadingThumb(true)
    try {
      const cropped = await getCroppedImg(thumbSource, thumbCropArea, 'thumbnail.jpg', THUMB_OUTPUT_WIDTH)
      const url = await uploadImageToMinIO(cropped)
      setThumbnailUrl(url)
      setCropperOpen(false)
    } catch (err) {
      console.error('Thumbnail upload error:', err)
      toast.error('Không thể tải ảnh bìa lên. Vui lòng thử lại.')
    } finally {
      setUploadingThumb(false)
    }
  }

  const processSelectedFile = (selected: File) => {
    if (submittingRef.current) return
    setDuration('')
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
    if (submittingRef.current) return
    if (!getAuthToken()) { router.push('/login?next=/upload'); return }
    if (title.trim().length < 3 || title.trim().length > 255 || description.length > 1000) { toast.error('Tiêu đề cần 3–255 ký tự; mô tả tối đa 1.000 ký tự.'); return }
    if (!file) {
      toast.error('Vui lòng chọn file video trước khi đăng.')
      return
    }
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề video.')
      return
    }

    if (!file || !/\.(mp4|mov|mkv)$/i.test(file.name)) { toast.error('Chỉ hỗ trợ tệp MP4, MOV hoặc MKV.'); return }
    submittingRef.current = true
    setLoading(true)
    setProgress(0)
    setUploaded(false)
    try {
      let session = uploadSession.current
      if (!session || session.file !== file) {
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

      session = { file, videoId: uploadRes.video_id, url: uploadRes.upload_url, uploaded: false }
      uploadSession.current = session
      }
      if (!session.uploaded) {
        await uploadFileWithProgress(session.url, file, setProgress)
        session.uploaded = true
      }

      setUploaded(true)

      await videoApi.confirmUpload(session.videoId)

      toast.success('Đã tải video lên thành công! Đang chuyển đến Video Library...')
      router.push('/videos')
    } catch (err: any) {
      console.error('Upload failed:', err)
      toast.error('Tải video lên thất bại. Vui lòng kiểm tra kết nối và thử lại.')
      // Deliberately stay on this page with the form intact so the user can
      // retry without re-filling everything or losing the selected file.
    } finally {
      submittingRef.current = false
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

      {/* Upload progress */}
      <div
        className="upload-progress-card"
        role="progressbar"
        aria-label="Tiến trình tải lên"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={uploaded ? 100 : progress}
      >
        <div className="upload-progress-head">
          <span>
            {uploaded ? 'Hoàn tất' : loading ? 'Đang tải lên' : file ? 'Sẵn sàng tải lên' : 'Chưa chọn video'}
          </span>
          <span>{uploaded ? 100 : progress}%</span>
        </div>
        <div className="upload-progress">
          <i className={uploaded ? 'done' : ''} style={{ width: `${uploaded ? 100 : progress}%` }} />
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
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) openThumbCropper(e.target.files[0])
                  // Allow picking the same file again after cancelling.
                  e.target.value = ''
                }}
              />

              {thumbnailUrl ? (
                <div className="thumb-preview-box">
                  <img src={thumbnailUrl} alt="Thumbnail Preview" className="thumb-preview-img" />
                  <div className="thumb-preview-overlay">
                    {thumbSource && (
                      <button
                        type="button"
                        className="thumb-btn primary"
                        onClick={() => setCropperOpen(true)}
                      >
                        <Crop size={14} /> Căn chỉnh lại
                      </button>
                    )}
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
                      onClick={() => {
                        setThumbnailUrl('')
                        setThumbSource(null)
                      }}
                    >
                      <X size={14} /> Xóa ảnh
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`thumb-upload-dropzone ${uploadingThumb ? 'uploading' : ''} ${isDraggingThumb ? 'dragging' : ''}`}
                  onClick={() => document.getElementById('vod-thumb-input')?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingThumb(true)
                  }}
                  onDragLeave={() => setIsDraggingThumb(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingThumb(false)
                    const dropped = e.dataTransfer.files?.[0]
                    if (dropped) openThumbCropper(dropped)
                  }}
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
                  onChange={(e) => {
                    setThumbnailUrl(e.target.value)
                    // A pasted link replaces the local image, so there's nothing to re-crop.
                    setThumbSource(null)
                  }}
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

      {/* Thumbnail Cropper Modal (16:9, exported at 1280×720) */}
      {cropperOpen && thumbSource && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 w-full max-w-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Crop size={16} className="text-coral" /> Căn chỉnh ảnh bìa
              </h3>
              <span className="text-[11px] text-zinc-400 text-right">Kéo để di chuyển · cuộn hoặc chụm để phóng to</span>
            </div>

            <div className="relative w-full aspect-video bg-zinc-950 rounded-xl overflow-hidden border border-white/10">
              <Cropper
                image={thumbSource}
                crop={thumbCrop}
                zoom={thumbZoom}
                maxZoom={4}
                aspect={THUMB_ASPECT}
                showGrid
                objectFit="cover"
                onCropChange={setThumbCrop}
                onCropComplete={(_, croppedPixels) => setThumbCropArea(croppedPixels)}
                onZoomChange={setThumbZoom}
              />
            </div>

            <div className="flex items-center gap-3 bg-zinc-950 p-2.5 rounded-xl border border-white/10">
              <ZoomOut size={15} className="text-zinc-400 shrink-0" />
              <input
                type="range"
                min={1}
                max={4}
                step={0.05}
                value={thumbZoom}
                onChange={(e) => setThumbZoom(Number(e.target.value))}
                className="w-full accent-[var(--primary)] h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                aria-label="Phóng to"
              />
              <ZoomIn size={15} className="text-zinc-400 shrink-0" />
              <span className="text-xs font-mono text-zinc-400 w-8 text-right">{thumbZoom.toFixed(1)}x</span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCropperOpen(false)}
                disabled={uploadingThumb}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleApplyThumbCrop}
                disabled={uploadingThumb || !thumbCropArea}
                className="coral-button px-4 py-1.5 rounded-xl text-xs font-bold bg-coral text-white flex items-center gap-1.5"
              >
                {uploadingThumb ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Đang tải lên...
                  </>
                ) : (
                  <>
                    <Check size={13} /> Áp dụng ảnh bìa
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


