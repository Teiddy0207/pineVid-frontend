'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Sparkles, Menu, Search, Bell, Video, Upload, Radio } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { Role } from '@/src/types'
import { authApi, UserProfile } from '@/src/lib/api/auth'
import { videoApi } from '@/src/lib/api/video'
import { getAuthToken } from '@/src/lib/api/client'

interface HeaderProps {
  role: Role
  setRole: (role: Role) => void
  onOpenMobileNav: () => void
}

export function Header({ role, setRole, onOpenMobileNav }: HeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const isStudio = role === 'streamer'
  const [profile, setProfile] = useState<UserProfile | null>(null)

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
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>

        <Link href="/" className="wordmark">
          <span>
            <Sparkles size={17} />
          </span>
          PipeVid
        </Link>
      </div>

      <nav className="main-nav">
        <Link href="/" className={pathname === '/' ? 'active' : ''}>
          Discover
        </Link>
        <Link href="/live/1" className={pathname.startsWith('/live/') ? 'active' : ''}>
          Live Room
        </Link>
        <Link href="/live" className={pathname === '/live' ? 'active' : ''}>
          Go Live
        </Link>
        <Link href="/videos" className={pathname === '/videos' ? 'active' : ''}>
          Studio Library
        </Link>
        <Link href="/upload" className={pathname === '/upload' ? 'active' : ''}>
          Upload
        </Link>
        <Link href="/channels" className={pathname === '/channels' ? 'active' : ''}>
          Channels
        </Link>
      </nav>

      <form onSubmit={handleSearchSubmit} className={`header-search relative ${mobileSearchOpen ? 'mobile-active' : ''}`}>
        <Search size={16} className="shrink-0 text-zinc-400 hover:text-white cursor-pointer transition-colors" onClick={handleSearchSubmit} />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search videos, channels..."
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
                <span className="text-[10px] text-zinc-400 animate-pulse">Đang tìm kiếm...</span>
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
                      <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded backdrop-blur-sm">
                        {v.duration || '03:45'}
                      </span>
                    </div>

                    {/* Meta & Title */}
                    <div className="flex-1 min-w-0 text-left space-y-1">
                      <h4 className="text-xs font-bold text-white group-hover:text-coral transition-colors line-clamp-1">
                        {v.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                        <span className="font-semibold text-zinc-300 truncate">
                          {v.creator?.name || 'Creator'}
                        </span>
                        <span>•</span>
                        <span className="px-1.5 py-0.5 bg-coral/15 text-coral rounded-md font-bold text-[9px]">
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
                  <p className="text-[10px] text-zinc-500">Thử tìm kiếm tên chuyên mục như "Gaming", "Science", "Esports"</p>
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
          aria-label="Search"
        >
          <Search size={18} />
        </button>
        <button className="header-icon" aria-label="Notifications">
          <Bell size={18} />
        </button>
        
        {/* Direct Go Live Button */}
        <Link
          href="/live"
          className="coral-button rounded-xl gap-1.5 font-bold px-3 py-1.5 flex items-center text-xs text-white bg-gradient-to-r from-rose-600 to-coral hover:brightness-110 shadow-lg shadow-rose-500/25 transition-all"
        >
          <Radio size={14} className="animate-pulse text-white" /> Go Live
        </Link>

        {/* Upload Video Button */}
        <Link
          href="/upload"
          className="glass-button rounded-xl gap-1.5 font-semibold px-3 py-1.5 flex items-center text-xs text-white hover:bg-white/15 transition-all"
        >
          <Upload size={14} /> Upload
        </Link>

        {isStudio && (
          <button
            className="role-switch"
            onClick={() => {
              setRole('viewer')
              router.push('/')
            }}
          >
            <Video size={14} /> Viewer Mode
          </button>
        )}

        <button
          className="avatar-button"
          onClick={() => router.push(profile ? (isStudio ? '/dashboard' : '/profile') : '/login')}
          title={profile ? profile.username : 'Click to Login'}
        >
          <Avatar text={avatarText} image={profile?.avatar} />
        </button>
      </div>
    </header>
  )
}
