'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Sparkles, Menu, Search, Bell, Video, UserRound } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'
import { Role } from '@/src/types'

interface HeaderProps {
  role: Role
  setRole: (role: Role) => void
  onOpenMobileNav: () => void
}

export function Header({ role, setRole, onOpenMobileNav }: HeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const isStudio = role === 'streamer'

  return (
    <header className="stream-header">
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
        streamly
      </Link>

      <nav className="main-nav">
        <Link href="/" className={pathname === '/' ? 'active' : ''}>
          Discover
        </Link>
        <Link href="/channels" className={pathname === '/channels' ? 'active' : ''}>
          Channels
        </Link>
        <button type="button">Categories</button>
      </nav>

      <div className="header-search">
        <Search size={16} />
        <input placeholder="Search videos, channels..." />
        <kbd>/</kbd>
      </div>

      <div className="header-actions">
        <button className="header-icon" aria-label="Notifications">
          <Bell size={18} />
        </button>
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
          onClick={() => router.push(isStudio ? '/dashboard' : '/profile')}
        >
          <Avatar text="NT" />
        </button>
      </div>
    </header>
  )
}
