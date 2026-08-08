'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Header } from './header'
import { MobileNav } from './mobile-nav'
import { Role } from '@/src/types'
import { Eye, Video } from 'lucide-react'
import { useRouter } from 'next/navigation'

export function AppShell({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('viewer')
  const [mobileOpen, setMobileOpen] = useState(false)
  const router = useRouter()
  const isStudio = role === 'streamer'

  return (
    <div className="stream-shell">
      <Header
        role={role}
        setRole={setRole}
        onOpenMobileNav={() => setMobileOpen(true)}
      />
      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        role={role}
      />
      <main className="stream-main">{children}</main>

      <div className="demo-role">
        <button
          className={!isStudio ? 'active' : ''}
          onClick={() => {
            setRole('viewer')
            router.push('/')
          }}
        >
          <Eye size={14} /> Viewer
        </button>
        <button
          className={isStudio ? 'active' : ''}
          onClick={() => {
            setRole('streamer')
            router.push('/dashboard')
          }}
        >
          <Video size={14} /> Streamer
        </button>
      </div>

      <Link href="/login" className="sign-in-float">
        Sign in
      </Link>
    </div>
  )
}
