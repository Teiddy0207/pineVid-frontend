'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Sparkles, Menu, Search, Bell, Video, Upload, Radio } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { Role } from '@/src/types'
import { authApi, UserProfile } from '@/src/lib/api/auth'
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
