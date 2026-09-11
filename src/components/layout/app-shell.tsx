'use client'

import React, { useEffect, useState } from 'react'
import { Header } from './header'
import { Sidebar } from './sidebar'
import { MobileNav } from './mobile-nav'
import { PageTransition } from './page-transition'
import { Role } from '@/src/types'
import { Eye, Video, LogOut, LogIn } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { authApi } from '@/src/lib/api/auth'

export function AppShell({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('viewer')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const isStudio = role === 'streamer'

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    setIsLoggedIn(!!token)
  }, [pathname])

  const handleAuthAction = () => {
    if (isLoggedIn) {
      authApi.logout()
      setIsLoggedIn(false)
      router.push('/login')
    } else {
      router.push('/login')
    }
  }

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
        setRole={setRole}
      />
      <div className="app-body">
        <Sidebar />
        <main className="stream-main">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  )
}
