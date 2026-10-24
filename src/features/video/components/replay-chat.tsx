'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/src/lib/api/client'
import type { PageResponse } from '@/src/lib/api/video'
import { Avatar } from '@/src/components/common/avatar'

interface ReplayMessage {
  id: number
  sent_at: string
  user: { name: string; avatar: string }
  text: string
}

export function ReplayChat({ videoId, startedAt, currentTimeSec }: {
  videoId: string
  startedAt: string
  currentTimeSec: number
}) {
  const [messages, setMessages] = useState<ReplayMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    setMessages([])
    setLoading(true)
    setFailed(false)
    const load = async () => {
      let page = 1
      const collected: ReplayMessage[] = []
      do {
        const result = await apiFetch<PageResponse<ReplayMessage>>(
          `/videos/${videoId}/replay-chat?page=${page}&limit=500`
        )
        if (cancelled) return
        collected.push(...result.data)
        setMessages([...collected])
        if (page >= result.pagination.total_pages) break
        page += 1
      } while (!cancelled)
    }
    load().catch(() => { if (!cancelled) setFailed(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [videoId, attempt])

  const start = Date.parse(startedAt)
  const visible = messages.filter((message) => {
    const offset = (Date.parse(message.sent_at) - start) / 1000
    return offset >= 0 && offset <= currentTimeSec
  }).slice(-100)
  const lastId = visible.at(-1)?.id

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = panel.current.scrollHeight
  }, [lastId])

  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50" aria-label="Phát lại trò chuyện">
      <div className="border-b border-white/10 px-4 py-3">
        <h2 className="font-semibold text-white">Trò chuyện trong buổi phát trực tiếp</h2>
      </div>
      <div ref={panel} className="h-80 overflow-y-auto p-4 space-y-3">
        {visible.map((message) => {
          const seconds = Math.max(0, Math.floor((Date.parse(message.sent_at) - start) / 1000))
          return (
            <div key={message.id} className="flex items-start gap-2 text-sm">
              <span className="shrink-0">
                <Avatar
                  text={message.user.name.slice(0, 1).toUpperCase() || 'U'}
                  src={/^https?:\/\//.test(message.user.avatar) ? message.user.avatar : undefined}
                />
              </span>
              <span className="shrink-0 text-xs text-zinc-500 tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
              <p className="min-w-0 break-words text-zinc-200"><span className="mr-2 font-semibold text-coral">{message.user.name}</span>{message.text}</p>
            </div>
          )
        })}
        {visible.length === 0 && <p className="text-sm text-zinc-400">{loading ? 'Đang tải trò chuyện…' : failed ? 'Không tải được trò chuyện. Hãy thử lại.' : messages.length ? 'Chưa có tin nhắn tại thời điểm này.' : 'Buổi phát này chưa có tin nhắn được lưu.'}</p>}
      </div>
      {(loading || failed) && <div className="border-t border-white/10 px-4 py-2 text-xs text-zinc-400">
        {failed ? <><span>Chưa tải được đầy đủ trò chuyện. </span><button className="text-coral" onClick={() => setAttempt((value) => value + 1)}>Thử lại</button></> : 'Đang tải lịch sử trò chuyện…'}
      </div>}
    </section>
  )
}
