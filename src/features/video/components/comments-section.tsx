'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquare, Send, Sparkles, CornerDownRight } from 'lucide-react'
import { videoApi, CommentItem } from '@/src/lib/api/video'
import { getAuthToken } from '@/src/lib/api/client'
import { Avatar } from '@/src/components/common/avatar'

interface CommentsSectionProps {
  videoId: string
}

function formatTime(createdAt: string) {
  return createdAt
    ? new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Gần đây'
}

export function CommentsSection({ videoId }: CommentsSectionProps) {
  const router = useRouter()
  const [comments, setComments] = useState<CommentItem[]>([])
  const [totalComments, setTotalComments] = useState(0)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [repliesByParent, setRepliesByParent] = useState<Record<string, CommentItem[]>>({})
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({})
  const [loadingReplies, setLoadingReplies] = useState<Record<string, boolean>>({})
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [replySubmitting, setReplySubmitting] = useState(false)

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

  const requireAuth = () => {
    if (getAuthToken()) return true
    router.push(`/login?next=/watch/${videoId}`)
    return false
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || submitting || !videoId) return
    if (!requireAuth()) return

    setSubmitting(true)
    try {
      const res = await videoApi.createComment(videoId, newComment.trim())
      if (res && res.id) {
        setComments((prev) => [res, ...prev])
        setTotalComments((prev) => prev + 1)
        setNewComment('')
      }
    } catch (err: any) {
      console.error('[CommentsSection] Create comment error:', err)
      if (err.message && err.message.includes('401')) {
        router.push(`/login?next=/watch/${videoId}`)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const toggleReplies = async (parentId: string) => {
    if (expandedReplies[parentId]) {
      setExpandedReplies((prev) => ({ ...prev, [parentId]: false }))
      return
    }

    setExpandedReplies((prev) => ({ ...prev, [parentId]: true }))
    if (repliesByParent[parentId]) return // already loaded once

    setLoadingReplies((prev) => ({ ...prev, [parentId]: true }))
    try {
      const res = await videoApi.getCommentReplies(parentId, 1, 50)
      setRepliesByParent((prev) => ({ ...prev, [parentId]: res?.data || [] }))
    } catch (err) {
      console.error('[CommentsSection] Fetch replies error:', err)
    } finally {
      setLoadingReplies((prev) => ({ ...prev, [parentId]: false }))
    }
  }

  const openReplyForm = (parentId: string) => {
    if (!requireAuth()) return
    setReplyingTo(parentId)
    setReplyText('')
  }

  const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault()
    if (!replyText.trim() || replySubmitting) return
    if (!requireAuth()) return

    setReplySubmitting(true)
    try {
      const res = await videoApi.createComment(videoId, replyText.trim(), parentId)
      if (res && res.id) {
        setRepliesByParent((prev) => ({
          ...prev,
          [parentId]: [...(prev[parentId] || []), res],
        }))
        setExpandedReplies((prev) => ({ ...prev, [parentId]: true }))
        setTotalComments((prev) => prev + 1)
        setReplyText('')
        setReplyingTo(null)
      }
    } catch (err: any) {
      console.error('[CommentsSection] Create reply error:', err)
      if (err.message && err.message.includes('401')) {
        router.push(`/login?next=/watch/${videoId}`)
      }
    } finally {
      setReplySubmitting(false)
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
                  <span className="text-[11px] text-zinc-500">{formatTime(c.created_at)}</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed font-normal">{c.content}</p>

                <div className="flex items-center gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => openReplyForm(c.id)}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-coral transition-colors"
                  >
                    Trả lời
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleReplies(c.id)}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-coral transition-colors flex items-center gap-1"
                  >
                    <CornerDownRight size={11} />
                    {loadingReplies[c.id]
                      ? 'Đang tải...'
                      : expandedReplies[c.id]
                      ? 'Ẩn câu trả lời'
                      : 'Xem câu trả lời'}
                  </button>
                </div>

                {replyingTo === c.id && (
                  <form
                    onSubmit={(e) => handleReplySubmit(e, c.id)}
                    className="mt-3 flex gap-2"
                  >
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Trả lời ${c.user?.name || 'bình luận'}...`}
                      className="flex-1 bg-zinc-950/80 border border-zinc-800 focus:border-coral/60 focus:ring-1 focus:ring-coral/60 rounded-lg p-2 text-xs text-zinc-200 placeholder-zinc-500 resize-none outline-none transition-all min-h-[50px]"
                      rows={1}
                      autoFocus
                    />
                    <div className="flex flex-col gap-1">
                      <button
                        type="submit"
                        disabled={replySubmitting || !replyText.trim()}
                        className="bg-coral/90 hover:bg-coral text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Gửi
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="text-[11px] text-zinc-500 hover:text-zinc-300"
                      >
                        Huỷ
                      </button>
                    </div>
                  </form>
                )}

                {expandedReplies[c.id] && (repliesByParent[c.id]?.length ?? 0) > 0 && (
                  <div className="mt-3 pl-4 border-l-2 border-zinc-800 space-y-3">
                    {repliesByParent[c.id].map((r) => (
                      <div key={r.id} className="flex gap-2.5">
                        <Avatar
                          text={r.user?.name ? r.user.name.slice(0, 2).toUpperCase() : 'US'}
                          size="normal"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="text-xs font-semibold text-zinc-200">
                              {r.user?.name || 'Khán giả'}
                            </span>
                            <span className="text-[10px] text-zinc-500">{formatTime(r.created_at)}</span>
                          </div>
                          <p className="text-xs text-zinc-300 leading-relaxed font-normal">
                            {r.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
