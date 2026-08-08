'use client'

import React from 'react'
import Link from 'next/link'
import { Sparkles, X, Home, Users, UserRound } from 'lucide-react'
import { Role } from '@/src/types'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  role: Role
}

export function MobileNav({ open, onClose, role }: MobileNavProps) {
  const isStudio = role === 'streamer'

  return (
    <aside className={`mobile-nav ${open ? 'open' : ''}`}>
      <div className="mobile-nav-head">
        <span className="wordmark">
          <span>
            <Sparkles size={17} />
          </span>
          streamly
        </span>
        <button onClick={onClose} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>

      <Link href="/" onClick={onClose}>
        <Home size={17} /> Discover
      </Link>
      <Link href="/channels" onClick={onClose}>
        <Users size={17} /> Channels
      </Link>
      <Link href={isStudio ? '/dashboard' : '/profile'} onClick={onClose}>
        <UserRound size={17} /> {isStudio ? 'Studio dashboard' : 'Your profile'}
      </Link>
    </aside>
  )
}
