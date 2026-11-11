'use client'

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { MoreHorizontal, Send, Heart } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { livestreamApi } from '@/src/lib/api/livestream'
import { getAuthToken, openEventStream } from '@/src/lib/api/client'

interface ChatMessageItem {
  text: string
  user: string
  avatar: string
}

interface ChatPanelProps {
  streamId?: string
  viewersCount?: number
  isLive?: boolean
  // Called whenever the room's chat channel broadcasts a heart event — from
  // ANY viewer, including this one's own click echoed back. Lets a parent
  // (the video player view) show a floating-heart animation for every heart
  // sent in the room, not just the ones this tab itself triggered.
  onHeartBroadcast?: (totalHearts: number) => void
  // Called once on connect with the room's current total ("heart_total"),
  // so a viewer joining mid-broadcast sees the real count instead of 0.
  onHeartTotal?: (totalHearts: number) => void
}

export function ChatPanel({ streamId = '1', viewersCount = 0, isLive = true, onHeartBroadcast, onHeartTotal }: ChatPanelProps) {
  const sendingRef = useRef(false)
  const [sending, setSending] = useState(false)
  const [heartError, setHeartError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [heartCount, setHeartCount] = useState(0)
  const [hearting, setHearting] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const feedRef = useRef<HTMLDivElement>(null)
  const followLatestRef = useRef(true)
  const [followingLatest, setFollowingLatest] = useState(true)

  const scrollToLatest = () => {
    followLatestRef.current = true
    setFollowingLatest(true)
    const feed = feedRef.current
    if (feed) feed.scrollTop = feed.scrollHeight
  }

  // Scroll only this panel. Reading earlier messages must not move the page
  // or pull the reader back down each time another message arrives.
  useLayoutEffect(() => {
    followLatestRef.current = true
    setFollowingLatest(true)
  }, [streamId])

  useLayoutEffect(() => {
    const feed = feedRef.current
    if (feed && followLatestRef.current) feed.scrollTop = feed.scrollHeight
  }, [messages])

  // Joining mid-broadcast: show the latest lines of the running session
  // (live-agg stores them within ~10 ms), then let SSE append new ones.
  useEffect(() => {
    if (!streamId) return
    let cancelled = false
    const RECENT = 50
    ;(async () => {
      try {
        const sessions = await livestreamApi.listSessions(streamId, 1, 1)
        const current = sessions.data?.[0]
        if (!current || current.ended_at) return
        const first = await livestreamApi.getSessionChatHistory(current.id, 1, RECENT)
        const total = first.pagination?.total_items ?? first.data.length
        let lines = first.data
        if (total > RECENT) {
          // Pages are oldest-first: the last full window spans the final two.
          const last = Math.ceil(total / RECENT)
          const [prev, tail] = await Promise.all([
            livestreamApi.getSessionChatHistory(current.id, last - 1, RECENT),
            livestreamApi.getSessionChatHistory(current.id, last, RECENT),
          ])
          lines = [...prev.data, ...tail.data].slice(-RECENT)
        }
        if (cancelled) return
        const history: ChatMessageItem[] = lines.map((m) => ({
          text: m.text, user: m.user?.name || 'Khách', avatar: m.user?.avatar || 'U',
        }))
        // Lines that arrived over SSE while this was loading may also be in
        // the history page — keep a single copy.
        setMessages((live) => [
          ...history,
          ...live.filter((l) => !history.some((h) => h.user === l.user && h.text === l.text)),
        ])
      } catch {
        // best-effort: the room still works with realtime messages only
      }
    })()
    return () => {
      cancelled = true
    }
  }, [streamId])

  // Real-time SSE Connection to Live Chat Room — carries both regular chat
  // messages (type: "chat") and heart reactions (type: "heart", with the
  // room's authoritative running total in `value`) from every viewer.
  useEffect(() => {
    if (!streamId) return

    return openEventStream(`/events/chat/${streamId}`, {
      onMessage: (event) => {
        try {
          const data = JSON.parse(event.data)
          if (!data) return

          if (data.type === 'heart_total') {
            setHeartCount(data.value || 0)
            onHeartTotal?.(data.value || 0)
            return
          }

          if (data.type === 'heart') {
            setHeartCount(data.value || 0)
            onHeartBroadcast?.(data.value || 0)
            return
          }

          if (data.text) {
            setMessages((prev) => [
              ...prev,
              { text: data.text, user: data.user?.name || 'Khách', avatar: data.user?.avatar || 'U' },
            ])
          }
        } catch (err) {
          // SSE ping comment or heartbeat
        }
      },
    })
  }, [streamId, onHeartBroadcast, onHeartTotal])

  const handleSendHeart = () => {
    if (!isLive || !streamId) return
    setHeartError(null)
    setHearting(true)
    setTimeout(() => setHearting(false), 500)

    // Sends a real heart to the backend and reflects its authoritative total.
    livestreamApi
      .heartStream(streamId)
      .then((res) => setHeartCount(res.total_hearts))
      .catch(() => setHeartError('Không gửi được lượt tim. Vui lòng thử lại.'))
  }

  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLive || !streamId || sendingRef.current || !message.trim()) return

    if (!getAuthToken()) {
      setSendError('Đăng nhập để tham gia trò chuyện.')
      return
    }

    const text = message.trim()
    sendingRef.current = true
    setSending(true)
    setMessage('')
    setSendError(null)

    // No optimistic copy: the hub echoes every message (ours included) back
    // over SSE with the sender's real account name, so adding one locally
    // would show it twice.
    try {
      await livestreamApi.sendChatMessage(streamId, text)
    } catch (err: any) {
      setMessage((draft) => draft || text)
      setSendError(err?.message?.includes('too many') ? 'Bạn gửi quá nhanh, hãy chờ một chút.' : 'Không gửi được tin nhắn, thử lại nhé.')
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  return (
    <aside className="chat-panel flex flex-col h-full bg-zinc-950/80 rounded-2xl border border-white/10 overflow-hidden">
      {/* Header */}
      <div className="chat-heading p-4 border-b border-white/10 flex items-center justify-between bg-zinc-900/50">
        <div>
          <strong className="flex items-center gap-2 text-white font-bold text-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
            Phòng chat trực tiếp
          </strong>
          <small className="text-gray-400 text-xs font-medium block mt-0.5">
            {viewersCount.toLocaleString()} người xem đang kết nối
          </small>
        </div>
        <button aria-label="Tùy chọn khác" className="text-gray-400 hover:text-white p-1">
          <MoreHorizontal size={18} />
        </button>
      </div>

      {/* Messages Feed */}
      <div
        ref={feedRef}
        className="chat-messages flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
        onScroll={() => {
          const feed = feedRef.current
          if (!feed) return
          const nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight <= 48
          followLatestRef.current = nearBottom
          setFollowingLatest(nearBottom)
        }}
      >
        {messages.length > 0 ? (
          messages.map((m, i) => (
            <div className="chat-message flex items-start gap-2.5 text-xs text-gray-200" key={`${m.user}-${i}`}>
              {/* The hub sends the sender's avatar URL, or their initial when they have none. */}
              <Avatar
                text={/^https?:\/\//.test(m.avatar) ? m.user.slice(0, 1).toUpperCase() : m.avatar}
                src={/^https?:\/\//.test(m.avatar) ? m.avatar : undefined}
                size="normal"
              />
              <div className="min-w-0 flex-1">
                <strong className="text-coral mr-1.5 font-semibold hover:underline cursor-pointer">
                  {m.user}:
                </strong>
                <span className="break-words">{m.text}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500 text-xs my-auto">
            <span>Chào mừng tới phòng chat trực tiếp!</span>
            <span className="text-[11px] mt-1 text-zinc-600">Hãy gửi tin nhắn đầu tiên bên dưới.</span>
          </div>
        )}
      </div>

      {!followingLatest && messages.length > 0 && (
        <button
          type="button"
          onClick={scrollToLatest}
          className="shrink-0 border-t border-white/10 bg-zinc-900 px-3 py-2 text-xs text-coral hover:bg-zinc-800"
        >
          ↓ Xuống tin nhắn mới nhất
        </button>
      )}

      {/* Footer Form & Heart Button */}
      <div className="chat-footer p-3 border-t border-white/10 bg-zinc-900/40">
        {!isLive && <p className="text-[11px] text-zinc-400 mb-2">Buổi phát đã dừng. Không thể gửi tin nhắn hoặc thả tim.</p>}
        {heartError && <p role="alert" className="text-[11px] text-rose-400 mb-2">{heartError}</p>}
        {sendError && <p className="text-[11px] text-rose-400 mb-2">{sendError}</p>}
        <form className="chat-form flex items-center gap-2" onSubmit={handleSubmitMessage}>
          <input
            className="flex-1 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-coral transition-colors"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Nhập tin nhắn trong chat trực tiếp..."
            maxLength={500}
            disabled={!isLive}
          />
          <button
            aria-label="Gửi tin nhắn"
            disabled={!isLive || sending || !message.trim()}
            type="submit"
            className="bg-coral text-white p-2 rounded-xl hover:brightness-110 transition-all shrink-0"
          >
            <Send size={15} />
          </button>
          <button
            type="button"
            onClick={handleSendHeart}
            className={`p-2 rounded-xl border border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all shrink-0 ${
              hearting ? 'scale-125' : ''
            }`}
            title="Gửi lượt tim"
            disabled={!isLive}
          >
            <Heart size={15} fill="currentColor" />
          </button>
        </form>
      </div>
    </aside>
  )
}
