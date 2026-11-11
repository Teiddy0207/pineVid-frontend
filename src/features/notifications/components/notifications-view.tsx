'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, CheckCheck, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'
import { useToast } from '@/src/components/common/toast-provider'
import { getAuthToken } from '@/src/lib/api/client'
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  NotificationItem,
} from '@/src/lib/api/notification'
import { formatRelativeTime } from '@/src/lib/utils/format'

const PAGE_SIZE = 15

export function NotificationsView() {
  const router = useRouter()
  const toast = useToast()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [unreadCount, setUnreadCount] = useState(0)
  const pendingReads = useRef(new Set<string>())
  const [loadError, setLoadError] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)

  const load = useCallback((p: number) => {
    const token = getAuthToken()
    if (!token) {
      router.push('/login?next=/notifications')
      return
    }
    setLoading(true)
    setLoadError(false)
    fetchNotifications(p, PAGE_SIZE)
      .then((res) => {
        setNotifications(res.data || [])
        setTotalPages(res.pagination?.total_pages || 1)
        setUnreadCount(res.unread_count || 0)
      })
      .catch((err) => {
        setLoadError(true)
        console.error('Failed to fetch notifications:', err)
        toast.error('Không thể tải thông báo. Vui lòng thử lại.')
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  useEffect(() => {
    load(page)
  }, [page, load])

  const handleMarkAllRead = async () => {
    const token = getAuthToken()
    if (!token) {
      router.push('/login?next=/notifications')
      return
    }
    setMarkingAll(true)
    try {
      await markAllNotificationsAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
      toast.success('Đã đánh dấu tất cả là đã đọc.')
    } catch (err) {
      console.error('Failed to mark all as read:', err)
      toast.error('Không thể đánh dấu tất cả đã đọc. Vui lòng thử lại.')
    } finally {
      setMarkingAll(false)
    }
  }

  const handleNotificationClick = async (n: NotificationItem) => {
    const token = getAuthToken()
    if (!token) {
      router.push('/login?next=/notifications')
      return
    }
    if (pendingReads.current.has(n.id)) return
    if (token && !n.is_read) {
      pendingReads.current.add(n.id)
      try {
        await markNotificationAsRead(n.id)
        setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item)))
        setUnreadCount((prev) => Math.max(0, prev - 1))
      } catch (err) {
        console.error('Failed to mark notification as read:', err)
        toast.error('Không thể đánh dấu thông báo đã đọc. Vui lòng thử lại.')
        return
      } finally {
        pendingReads.current.delete(n.id)
      }
    }
    if (n.target_url) router.push(n.target_url)
  }

  return (
    <div className="content-view">
      <SectionTitle
        title={`Tất cả thông báo${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ''}`}
      />

      <div className="flex justify-end mb-4">
        <button
          onClick={handleMarkAllRead}
          disabled={markingAll || unreadCount === 0}
          className="glass-button px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {markingAll ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
          Đánh dấu đã đọc tất cả
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-zinc-400 flex flex-col items-center gap-2">
          <Loader2 size={28} className="animate-spin" />
          Đang tải thông báo...
        </div>
      ) : loadError ? (
        <div role="alert" className="p-8 text-center text-zinc-300">
          <p>Không thể tải thông báo. Vui lòng thử lại.</p>
          <button className="glass-button mt-3" onClick={() => load(page)}>Thử lại</button>
        </div>
      ) : notifications.length > 0 ? (
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleNotificationClick(n)}
              className={`w-full flex items-start gap-3 p-3.5 rounded-2xl border transition-all text-left ${
                !n.is_read
                  ? 'bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/20'
                  : 'bg-zinc-900/40 border-white/10 hover:bg-white/5'
              }`}
            >
              <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-white/15 flex items-center justify-center font-bold text-xs text-white">
                {n.sender.avatar ? (
                  <img src={n.sender.avatar} alt={n.sender.name} className="w-full h-full object-cover" />
                ) : (
                  n.sender.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-sm font-bold text-white line-clamp-1">{n.title}</h5>
                  <span className="text-[11px] text-zinc-400 shrink-0">{formatRelativeTime(n.created_at)}</span>
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{n.message}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-zinc-900/50 border border-white/10 text-center flex flex-col items-center justify-center">
          <Bell size={32} className="text-zinc-500 mb-3" />
          <h3 className="text-white font-semibold mb-1 text-sm">Chưa có thông báo nào</h3>
          <p className="text-xs text-zinc-400 max-w-sm">
            Thông báo phát trực tiếp hoặc video mới từ kênh bạn theo dõi sẽ xuất hiện tại đây.
          </p>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            className="page-btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={16} /> Trước
          </button>
          <span className="text-xs text-zinc-400">
            Trang {page} / {totalPages}
          </span>
          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Sau <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
