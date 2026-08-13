'use client'

import React, { useState, useEffect } from 'react'
import { MessageSquare, Send, Sparkles } from 'lucide-react'
import { videoApi } from '@/src/lib/api/video'
import { Avatar } from '@/src/components/common/avatar'

interface CommentsSectionProps {
  videoId: string
}

export function CommentsSection({ videoId }: CommentsSectionProps) {
  const [comments, setComments] = useState<any[]>([])
  const [totalComments, setTotalComments] = useState(0)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchComments = () => {
    if (!videoId) return
    videoApi
      .getComments(videoId, 1, 20)
      .then((res) => {
        if (res && res.data) {
          setComments(res.data)
          if (res.pagination) {
            setTotalComments(res.pagination.total_items)
          }
        }
      })
      .catch((err) => console.error('[CommentsSection] Fetch error:', err))
  }

  useEffect(() => {
    fetchComments()
    // Poll every 5 seconds to get live comments posted by bot or other viewers
    const interval = setInterval(fetchComments, 5000)
    return () => clearInterval(interval)
  }, [videoId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || submitting || !videoId) return

    setSubmitting(true)
    try {
      const res = await videoApi.createComment(videoId, newComment.trim())
      if (res && res.id) {
        setComments((prev) => [res, ...prev])
        setTotalComments((prev) => prev + 1)
        setNewComment('')
      }
    } catch (err) {
      console.error('[CommentsSection] Create comment error:', err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="cinema-comments-box mt-6 p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <MessageSquare size={18} className="text-coral" />
          <span>Bình luận ({totalComments})</span>
        </h3>
        <span className="text-xs text-zinc-400 flex items-center gap-1">
          <Sparkles size={12} className="text-yellow-400" /> Realtime Live Discussion
        </span>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mb-6 flex gap-3">
        <Avatar text="ME" size="normal" />
        <div className="flex-1 relative">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Viết bình luận của bạn về video..."
            className="w-full bg-zinc-950/80 border border-zinc-800 focus:border-coral/60 focus:ring-1 focus:ring-coral/60 rounded-xl p-3 text-sm text-zinc-200 placeholder-zinc-500 resize-none outline-none transition-all min-h-[70px]"
            rows={2}
          />
          <div className="flex justify-end mt-2">
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="bg-gradient-to-r from-coral to-orange-500 hover:from-coral/90 hover:to-orange-600 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-coral/20"
            >
              <Send size={13} />
              <span>{submitting ? 'Đang gửi...' : 'Bình luận'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Comments List */}
      <div className="comments-list space-y-4">
        {comments.length > 0 ? (
          comments.map((c) => (
            <div
              key={c.id}
              className="comment-card flex gap-3.5 p-3.5 rounded-xl bg-zinc-950/40 border border-zinc-800/40 hover:border-zinc-700/60 transition-all"
            >
              <Avatar
                text={c.user?.name ? c.user.name.slice(0, 2).toUpperCase() : 'US'}
                size="normal"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-zinc-200">
                    {c.user?.name || 'Khán giả'}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {c.created_at ? new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Gần đây'}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed font-normal">
                  {c.content}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs text-zinc-500 italic border border-dashed border-zinc-800 rounded-xl">
            Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nghĩ về video!
          </div>
        )}
      </div>
    </div>
  )
}
