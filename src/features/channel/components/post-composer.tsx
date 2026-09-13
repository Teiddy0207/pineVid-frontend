'use client'

import React, { useRef, useState } from 'react'
import { ImagePlus, Send, X, Loader2 } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { useToast } from '@/src/components/common/toast-provider'
import { uploadImageToMinIO } from '@/src/lib/api/upload'
import { postApi, PostItem } from '@/src/lib/api/post'

interface PostComposerProps {
  authorName: string
  authorAvatar?: string
  onPosted: (post: PostItem) => void
}

const MAX_CONTENT_LENGTH = 2000

// A text(+image) status-update composer for a user's own wall — modeled
// directly on the comment composer in comments-section.tsx (avatar +
// textarea + submit, disabled while empty/submitting), plus an optional
// image attachment reusing the same uploadImageToMinIO() flow the studio
// thumbnail uploader already uses.
export function PostComposer({ authorName, authorAvatar, onPosted }: PostComposerProps) {
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handlePickImage = () => fileInputRef.current?.click()

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const url = await uploadImageToMinIO(file)
      setImageUrl(url)
    } catch (err) {
      console.error('[PostComposer] Image upload error:', err)
      toast.error('Không thể tải ảnh lên. Vui lòng thử lại.')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || submitting) return

    setSubmitting(true)
    try {
      const post = await postApi.createPost(trimmed, imageUrl || undefined)
      onPosted(post)
      setContent('')
      setImageUrl('')
      toast.success('Đã đăng bài viết.')
    } catch (err) {
      console.error('[PostComposer] Create post error:', err)
      toast.error('Không thể đăng bài viết. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 flex gap-3 p-4 rounded-2xl bg-zinc-900/60 border border-white/10"
    >
      <Avatar text={authorName.slice(0, 2).toUpperCase()} image={authorAvatar} size="normal" />
      <div className="flex-1">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value.slice(0, MAX_CONTENT_LENGTH))}
          placeholder="Bạn đang nghĩ gì? Chia sẻ lên tường của bạn..."
          rows={3}
          className="w-full bg-zinc-950/80 border border-zinc-800 focus:border-coral/60 focus:ring-1 focus:ring-coral/60 rounded-xl p-3 text-sm text-zinc-200 placeholder-zinc-500 resize-none outline-none transition-all"
        />

        {imageUrl && (
          <div className="relative mt-2 inline-block">
            <img src={imageUrl} alt="Ảnh đính kèm" className="max-h-48 rounded-xl border border-white/10" />
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-black text-white rounded-full p-1"
              aria-label="Xoá ảnh"
            >
              <X size={12} />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between mt-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <button
            type="button"
            onClick={handlePickImage}
            disabled={uploadingImage}
            className="text-xs font-semibold text-zinc-400 hover:text-coral transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
            {uploadingImage ? 'Đang tải ảnh...' : 'Thêm ảnh'}
          </button>

          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="bg-gradient-to-r from-coral to-orange-500 hover:from-coral/90 hover:to-orange-600 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-coral/20"
          >
            <Send size={13} />
            <span>{submitting ? 'Đang đăng...' : 'Đăng bài'}</span>
          </button>
        </div>
      </div>
    </form>
  )
}
