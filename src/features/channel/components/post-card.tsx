'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ThumbsUp, Trash2 } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { useToast } from '@/src/components/common/toast-provider'
import { getAuthToken } from '@/src/lib/api/client'
import { formatRelativeTime } from '@/src/lib/utils/format'
import { postApi, PostItem } from '@/src/lib/api/post'

interface PostCardProps {
  post: PostItem
  isOwner: boolean
  onDeleted: (postId: string) => void
}

interface LikeState {
  liked: boolean
  count: number
}

// Renders one wall status-update. Like toggling mirrors comments-section.tsx's
// handleToggleCommentLike (optimistic update, reconcile with server response,
// roll back on failure); delete is owner-only with a confirm() guard, same
// pattern as live-settings.tsx's handleResetKey.
export function PostCard({ post, isOwner, onDeleted }: PostCardProps) {
  const router = useRouter()
  const toast = useToast()
  const [likeState, setLikeState] = useState<LikeState>({ liked: post.is_liked, count: post.like_count })
  const likingRef = useRef(false)
  const [liking, setLiking] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => { setImageFailed(false) }, [post.image_url])
  useEffect(() => {
    if (!likingRef.current) setLikeState({ liked: post.is_liked, count: post.like_count })
  }, [post.id, post.is_liked, post.like_count])
  const [deleting, setDeleting] = useState(false)

  const requireAuth = () => {
    if (getAuthToken()) return true
    router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
    return false
  }

  const handleToggleLike = async () => {
    if (likingRef.current || !requireAuth()) return
    likingRef.current = true
    setLiking(true)
    const previous = likeState
    const optimistic = { liked: !previous.liked, count: Math.max(0, previous.count + (previous.liked ? -1 : 1)) }
    setLikeState(optimistic)
    try {
      const res = await postApi.togglePostLike(post.id)
      setLikeState({ liked: res.liked, count: res.total_likes })
    } catch (err) {
      console.error('[PostCard] Toggle post like error:', err)
      toast.error('Không thể thích bài viết này. Vui lòng thử lại.')
      setLikeState(previous)
    } finally {
      likingRef.current = false
      setLiking(false)
    }
  }

  const handleDelete = async () => {
    if (deleting) return
    if (!confirm('Bạn có chắc muốn xoá bài viết này?')) return
    setDeleting(true)
    try {
      await postApi.deletePost(post.id)
      onDeleted(post.id)
      toast.success('Đã xoá bài viết.')
    } catch (err) {
      console.error('[PostCard] Delete post error:', err)
      toast.error('Không thể xoá bài viết. Vui lòng thử lại.')
      setDeleting(false)
    }
  }

  return (
    <div className="post-card flex gap-3.5 p-4 rounded-xl bg-zinc-950/40 border border-zinc-800/40 hover:border-zinc-700/60 transition-all">
      <Avatar text={post.author.name.slice(0, 2).toUpperCase()} image={post.author.avatar} size="normal" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-semibold text-zinc-200">{post.author.name}</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-500">{formatRelativeTime(post.created_at)}</span>
            {isOwner && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="text-zinc-500 hover:text-red-400 transition-colors disabled:opacity-50"
                aria-label="Xoá bài viết"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{post.content}</p>

        {post.image_url && (imageFailed ? (
          <div role="alert" className="mt-3 text-xs text-zinc-400">
            <p>Không tải được ảnh bài viết.</p>
            <button type="button" className="mt-1 text-coral" onClick={() => setImageFailed(false)}>Thử lại ảnh</button>
          </div>
        ) : (
          <img
            src={post.image_url}
            alt="Ảnh bài viết"
            onError={() => setImageFailed(true)}
            className="mt-3 max-h-96 w-full object-cover rounded-xl border border-white/10"
          />
        ))}

        <div className="flex items-center gap-3 mt-3">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={liking}
            aria-label={likeState.liked ? 'Bỏ thích bài viết' : 'Thích bài viết'}
            className={`text-[11px] font-semibold transition-colors flex items-center gap-1 ${
              likeState.liked ? 'text-coral' : 'text-zinc-400 hover:text-coral'
            }`}
          >
            <ThumbsUp size={11} fill={likeState.liked ? 'currentColor' : 'none'} />
            {likeState.count > 0 ? likeState.count : 'Thích'}
          </button>
        </div>
      </div>
    </div>
  )
}
