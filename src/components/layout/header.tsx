'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Sparkles, Menu, Search, Bell, Video, Upload } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { Role } from '@/src/types'
import { authApi, UserProfile } from '@/src/lib/api/auth'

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

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (token) {
      authApi
        .getProfile()
        .then((data) => setProfile(data))
        .catch(() => setProfile(null))
    }
  }, [])

  const avatarText = profile?.username
    ? profile.username.slice(0, 2).toUpperCase()
    : 'U'

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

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
        <Link href="/live/1" className={pathname.startsWith('/live') ? 'active' : ''}>
          Live Streams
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

      <div className={`header-search ${mobileSearchOpen ? 'mobile-active' : ''}`}>
        <Search size={16} />
        <input placeholder="Search videos, channels..." />
        <kbd>/</kbd>
      </div>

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
        
        <Link href="/upload" className="coral-button rounded-xl gap-2 font-bold px-3.5 py-1.5 flex items-center text-xs text-white bg-gradient-to-r from-coral to-rose-500 hover:brightness-110 shadow-lg shadow-coral/25 transition-all">
          <Upload size={15} /> Upload Video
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
          <Avatar text={avatarText} />
        </button>
      </div>
    </header>
  )
}
