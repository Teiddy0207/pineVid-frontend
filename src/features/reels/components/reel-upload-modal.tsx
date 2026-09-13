'use client'

import React, { useRef, useState } from 'react'
import { X, Film, UploadCloud, Loader2 } from 'lucide-react'
import { videoApi } from '@/src/lib/api/video'
import { uploadFileWithProgress } from '@/src/lib/api/upload'
import { useToast } from '@/src/components/common/toast-provider'

interface ReelUploadModalProps {
  onClose: () => void
}

// Lightweight, single-step upload for a Reel — deliberately not the 4-step
// VOD stepper in upload-view.tsx: just a file + a caption, calling the same
// three video-upload primitives (createUploadUrl → uploadFileWithProgress →
// confirmUpload) with is_reel: true.
export function ReelUploadModal({ onClose }: ReelUploadModalProps) {
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [progress, setProgress] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
  }

  const handleSubmit = async () => {
    if (!file || submitting) return
    setSubmitting(true)
    try {
      const uploadRes = await videoApi.createUploadUrl({
        title: caption.trim() || `Reel ${Date.now()}`,
        category: 'Reels',
        file_name: file.name,
        is_reel: true,
      })
      await uploadFileWithProgress(uploadRes.upload_url, file, setProgress)
      await videoApi.confirmUpload(uploadRes.video_id)
      toast.success('Đã đăng Reel! Video sẽ xuất hiện sau khi xử lý xong.')
      onClose()
    } catch (err) {
      console.error('[ReelUploadModal] Upload error:', err)
      toast.error('Không thể đăng Reel. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Film size={18} className="text-coral" /> Đăng Reel mới
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white" aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handlePickFile}
        />

        {previewUrl ? (
          <div
            className="relative w-full aspect-[9/16] max-h-72 mx-auto rounded-xl overflow-hidden bg-black mb-3 cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <video src={previewUrl} className="w-full h-full object-cover" muted playsInline />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-[9/16] max-h-72 mx-auto rounded-xl border-2 border-dashed border-zinc-700 hover:border-coral/50 flex flex-col items-center justify-center gap-2 text-zinc-400 mb-3 transition-colors"
          >
            <UploadCloud size={28} />
            <span className="text-xs font-semibold">Chọn video dọc từ máy</span>
          </button>
        )}

        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value.slice(0, 255))}
          placeholder="Viết caption cho Reel của bạn..."
          rows={2}
          className="w-full bg-zinc-950/80 border border-zinc-800 focus:border-coral/60 rounded-xl p-3 text-sm text-zinc-200 placeholder-zinc-500 resize-none outline-none mb-4"
        />

        {submitting && (
          <div className="mb-3">
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-coral transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-[11px] text-zinc-400 mt-1 text-center">Đang tải lên... {progress}%</p>
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={!file || submitting}
          className="w-full bg-gradient-to-r from-coral to-rose-500 hover:opacity-95 text-white font-bold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? <Loader2 size={15} className="animate-spin" /> : <Film size={15} />}
          {submitting ? 'Đang đăng...' : 'Đăng Reel'}
        </button>
      </div>
    </div>
  )
}
