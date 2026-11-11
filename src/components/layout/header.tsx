'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Play, Menu, Search, Bell, Video, Upload, Radio } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { useToast } from '@/src/components/common/toast-provider'
import { Role } from '@/src/types'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi } from '@/src/lib/api/video'
import { getAuthToken, openEventStream } from '@/src/lib/api/client'

import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  NotificationItem,
} from '@/src/lib/api/notification'

interface HeaderProps {
  role: Role
  setRole: (role: Role) => void
  onOpenMobileNav: () => void
}

export function Header({ role, setRole, onOpenMobileNav }: HeaderProps) {
  const router = useRouter()
  const toast = useToast()
  const pendingReads = useRef(new Set<string>())
  const [markingAll, setMarkingAll] = useState(false)
  const [notificationsError, setNotificationsError] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const pathname = usePathname()
  const isStudio = role === 'streamer'
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [showNotifDropdown, setShowNotifDropdown] = useState(false)
  const [bellBounce, setBellBounce] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  const loadNotifications = () => {
    const token = getAuthToken()
    if (token) {
      setNotificationsError(false)
      setNotificationsLoading(true)
      fetchNotifications()
        .then((res) => {
          if (res && res.data) {
            setNotifications(res.data)
            setUnreadCount(res.unread_count || 0)
          }
        })
        .catch(() => setNotificationsError(true))
        .finally(() => setNotificationsLoading(false))
    }
  }

  // Subscribe to SSE notification stream
  useEffect(() => {
    const token = getAuthToken()
    if (!token) return

    // Authenticated stream: the backend resolves whose notifications to send
    // from the token, never from a client-chosen user id.
    return openEventStream(
      '/events/notifications',
      {
        onMessage: (event) => {
          try {
            const notif: NotificationItem = JSON.parse(event.data)
            setNotifications((prev) => [notif, ...prev])
            setUnreadCount((prev) => prev + 1)
            // Bounce once to catch attention, then stop — an unbounded
            // animate-bounce distracts for as long as any notification is unread.
            setBellBounce(true)
            setTimeout(() => setBellBounce(false), 1000)
          } catch (err) {
            // ignore parse error
          }
        },
      },
      { auth: true }
    )
  }, [profile])

  // Close the notification dropdown when clicking anywhere outside of it.
  useEffect(() => {
    if (!showNotifDropdown) return
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showNotifDropdown])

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
        setNotifications((prev) => prev.map((item) => item.id === n.id ? { ...item, is_read: true } : item))
        setUnreadCount((prev) => Math.max(0, prev - 1))
      } catch (err) {
        toast.error('Không thể đánh dấu thông báo đã đọc. Vui lòng thử lại.')
        return
      } finally {
        pendingReads.current.delete(n.id)
      }
    }
    setShowNotifDropdown(false)
    if (n.target_url) {
      router.push(n.target_url)
    }
  }

  const handleMarkAllRead = async () => {
    const token = getAuthToken()
    if (!token) {
      router.push('/login?next=/notifications')
      return
    }
    if (markingAll) return
    setMarkingAll(true)
    try {
      await markAllNotificationsAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err)
      toast.error('Không thể đánh dấu tất cả đã đọc. Vui lòng thử lại.')
    } finally {
      setMarkingAll(false)
    }
  }

  const loadProfile = () => {
    const token = getAuthToken()
    if (token) {
      authApi
        .getProfile()
        .then((data) => setProfile({ ...data }))
        .catch(() => setProfile(null))
    }
  }

  useEffect(() => {
    loadProfile()
    if (typeof window !== 'undefined') {
      window.addEventListener('profileUpdated', loadProfile)
      return () => window.removeEventListener('profileUpdated', loadProfile)
    }
  }, [pathname])

  const avatarText = profile?.username
    ? profile.username.slice(0, 2).toUpperCase()
    : 'U'

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  // Global hotkey '/' to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Live search suggestions
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([])
      setShowDropdown(false)
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    setShowDropdown(true)

    const timer = setTimeout(() => {
      videoApi
        .getPublicVideos(1, 8, '', searchQuery.trim())
        .then((res) => {
          if (res && res.data) {
            setSuggestions(res.data)
          } else {
            setSuggestions([])
          }
        })
        .catch(() => setSuggestions([]))
        .finally(() => setIsSearching(false))
    }, 200)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      setShowDropdown(false)
      router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <header className="stream-header">
      <div className="header-left">
        <button
          className="mobile-menu"
          onClick={onOpenMobileNav}
          aria-label="Mở menu"
        >
          <Menu size={21} />
        </button>

        <Link href="/" className="wordmark">
          <span>
            <Play size={14} fill="currentColor" />
          </span>
          PipeVid
        </Link>
      </div>

      <form onSubmit={handleSearchSubmit} className={`header-search relative ${mobileSearchOpen ? 'mobile-active' : ''}`}>
        <Search size={16} className="shrink-0 text-zinc-400 hover:text-white cursor-pointer transition-colors" onClick={handleSearchSubmit} />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Tìm kiếm video, kênh..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => {
            if (searchQuery.trim()) setShowDropdown(true)
          }}
          onBlur={() => {
            setTimeout(() => setShowDropdown(false), 250)
          }}
        />
        <kbd>/</kbd>

        {/* Ultra-Smooth Animated Search Suggestions Dropdown */}
        {showDropdown && searchQuery.trim() && (
          <div className="absolute top-[calc(100%+8px)] left-0 sm:left-auto sm:right-0 w-[calc(100vw-32px)] sm:w-[440px] max-h-[420px] bg-zinc-950/95 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl shadow-black/90 overflow-hidden z-50 p-3 space-y-2 animate-in fade-in slide-in-from-top-3 duration-200 flex flex-col">
            <div className="flex items-center justify-between px-2 pt-1 pb-2 border-b border-white/10">
              <span className="text-[11px] font-bold text-coral uppercase tracking-wider flex items-center gap-1.5">
                <Search size={12} /> Kết quả gợi ý cho "{searchQuery}"
              </span>
              {isSearching && (
                <span className="text-[11.5px] text-zinc-400 animate-pulse">Đang tìm kiếm...</span>
              )}
            </div>

            {/* Scrollable Container */}
            <div className="overflow-y-auto space-y-1.5 max-h-[300px] pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
              {suggestions.length > 0 ? (
                suggestions.map((v) => (
                  <div
                    key={v.id}
                    onMouseDown={() => {
                      setShowDropdown(false)
                      router.push(`/watch/${v.id}`)
                    }}
                    className="flex items-center gap-3.5 p-2 rounded-2xl hover:bg-white/10 border border-transparent hover:border-white/10 transition-all cursor-pointer group"
                  >
                    {/* Thumbnail Preview */}
                    <div className="relative w-24 h-14 rounded-xl overflow-hidden bg-zinc-900 shrink-0 border border-white/10">
                      <img
                        src={v.thumbnail_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'}
                        alt={v.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {v.duration && (
                        <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[11.5px] font-bold px-1.5 py-0.5 rounded backdrop-blur-sm">
                          {v.duration}
                        </span>
                      )}
                    </div>

                    {/* Meta & Title */}
                    <div className="flex-1 min-w-0 text-left space-y-1">
                      <h4 className="text-xs font-bold text-white group-hover:text-coral transition-colors line-clamp-1">
                        {v.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[11.5px] text-zinc-400">
                        <span className="font-semibold text-zinc-300 truncate">
                          {v.creator?.name || 'Creator'}
                        </span>
                        <span>•</span>
                        <span className="px-1.5 py-0.5 bg-coral/15 text-coral rounded-md font-bold text-[11.5px]">
                          {v.category || 'VOD'}
                        </span>
                        <span>•</span>
                        <span>{(v.views || 0).toLocaleString()} lượt xem</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-xs text-zinc-400 space-y-1">
                  <p>Không tìm thấy video nào cho "{searchQuery}"</p>
                  <p className="text-[11.5px] text-zinc-500">Thử tìm kiếm tên chuyên mục như "Gaming", "Science", "Esports"</p>
                </div>
              )}
            </div>

            {/* Dropdown Footer Action Button */}
            <button
              type="submit"
              onMouseDown={() => {
                setShowDropdown(false)
                router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`)
              }}
              className="w-full text-center py-2.5 text-xs font-bold bg-gradient-to-r from-coral/20 to-rose-500/20 hover:from-coral/30 hover:to-rose-500/30 text-white rounded-2xl border border-coral/30 mt-1 transition-all flex items-center justify-center gap-1.5 shadow"
            >
              Xem tất cả kết quả cho "{searchQuery}" →
            </button>
          </div>
        )}
      </form>

      <div className="header-actions">
        <button
          className="mobile-search-btn"
          onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
          aria-label="Tìm kiếm"
        >
          <Search size={18} />
        </button>
        <div className="relative" ref={notifRef}>
          <button
            className="header-icon relative"
            aria-label="Thông báo"
            aria-expanded={showNotifDropdown}
            onClick={() => {
              setShowNotifDropdown(!showNotifDropdown)
              if (!showNotifDropdown) {
                if (!getAuthToken()) {
                  setShowNotifDropdown(false)
                  router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
                  return
                }
                loadNotifications()
              }
            }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                className={`absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white font-extrabold text-[11.5px] rounded-full flex items-center justify-center shadow-lg shadow-rose-500/50 ${
                  bellBounce ? 'animate-bounce' : ''
                }`}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Real-time Notification Dropdown */}
          {showNotifDropdown && (
            <div className="absolute top-[calc(100%+12px)] right-0 w-[340px] sm:w-[380px] max-h-[460px] bg-zinc-950/95 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl shadow-black/90 overflow-hidden z-50 p-3 space-y-2 animate-in fade-in slide-in-from-top-3 duration-200 flex flex-col">
              <div className="flex items-center justify-between px-2 pt-1 pb-2 border-b border-white/10">
                <span className="text-[11px] font-bold text-coral uppercase tracking-wider flex items-center gap-1.5">
                  <Bell size={13} /> Thông báo mới ({unreadCount} chưa đọc)
                </span>
                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      disabled={markingAll}
                      className="text-[11.5px] text-zinc-400 hover:text-white transition-colors"
                    >
                      Đánh dấu tất cả
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotifDropdown(false)}
                    className="text-[11.5px] text-zinc-400 hover:text-white transition-colors"
                  >
                    Đóng
                  </button>
                </div>
              </div>

              {/* Notification Items List */}
              <div className="overflow-y-auto space-y-1.5 max-h-[340px] pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
                {notificationsLoading ? (
                  <p className="p-4 text-sm text-zinc-400">Đang tải thông báo...</p>
                ) : notificationsError ? (
                  <div role="alert" className="p-4 text-sm text-zinc-300">
                    <p>Không thể tải thông báo. Vui lòng thử lại.</p>
                    <button onClick={loadNotifications} className="mt-2 text-coral">Thử lại</button>
                  </div>
                ) : notifications.length > 0 ? (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className={`w-full flex items-start gap-3 p-2.5 rounded-2xl border transition-all cursor-pointer group text-left ${
                        !n.is_read
                          ? 'bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/20'
                          : 'hover:bg-white/10 border-transparent hover:border-white/10'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-white/15 flex items-center justify-center font-bold text-xs text-white">
                        {n.sender.avatar ? (
                          <img src={n.sender.avatar} alt={n.sender.name} className="w-full h-full object-cover" />
                        ) : (
                          n.sender.name.slice(0, 2).toUpperCase()
                        )}
                      </div>

                      <div className="flex-1 min-w-0 text-left space-y-0.5">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-bold text-white group-hover:text-coral transition-colors line-clamp-1">
                            {n.title}
                          </h5>
                          <span className="text-[11.5px] text-zinc-400 font-mono">
                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-300 line-clamp-2 leading-tight">
                          {n.message}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="py-8 text-center text-xs text-zinc-400 space-y-1">
                    <Bell size={24} className="mx-auto text-zinc-600 mb-2" />
                    <p>Chưa có thông báo nào</p>
                    <p className="text-[11.5px] text-zinc-500">Thông báo Go-Live hoặc Video mới từ kênh theo dõi sẽ xuất hiện tại đây</p>
                  </div>
                )}
              </div>
              <Link
                href="/notifications"
                onClick={() => setShowNotifDropdown(false)}
                className="block text-center text-[11px] font-semibold text-zinc-300 hover:text-white py-2 border-t border-white/10 transition-colors"
              >
                Xem tất cả thông báo
              </Link>
            </div>
          )}
        </div>

        {/* Direct Go Live Button */}
        <Link
          href="/live"
          className="header-cta coral-button rounded-xl gap-1.5 font-bold px-3 py-1.5 flex items-center text-xs text-white bg-gradient-to-r from-rose-600 to-coral hover:brightness-110 shadow-lg shadow-rose-500/25 transition-all"
          aria-label="Phát trực tiếp"
        >
          <Radio size={14} /> <span className="header-btn-label">Phát trực tiếp</span>
        </Link>

        {/* Upload Video Button */}
        <Link
          href="/upload"
          className="header-cta glass-button rounded-xl gap-1.5 font-semibold px-3 py-1.5 flex items-center text-xs text-white hover:bg-white/15 transition-all"
          aria-label="Tải lên"
        >
          <Upload size={14} /> <span className="header-btn-label">Tải lên</span>
        </Link>

        {isStudio && (
          <button
            className="role-switch"
            onClick={() => {
              setRole('viewer')
              router.push('/')
            }}
          >
            <Video size={14} /> Chế độ người xem
          </button>
        )}

        <button
          className="avatar-button"
          onClick={() => router.push(profile ? (isStudio ? '/dashboard' : '/profile') : '/login')}
          title={profile ? profile.username : 'Nhấp để đăng nhập'}
        >
          <Avatar text={avatarText} image={profile?.avatar} />
        </button>
      </div>
    </header>
  )
}
