'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck, LogOut, Loader2 } from 'lucide-react'
import { authApi } from '@/src/lib/api/auth'
import { getAuthToken } from '@/src/lib/api/client'
import { PageTransition } from './page-transition'

// Deliberately does NOT reuse AppShell/Header/Sidebar — the admin area is a
// separate interface (own top bar, own accent color, no consumer nav), not
// a page embedded in the public site.
export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/login')
      return
    }
    authApi
      .getProfile()
      .then((p) => {
        if (p.role !== 'admin') {
          router.replace('/')
          return
        }
        setChecked(true)
      })
      .catch(() => router.replace('/'))
  }, [router])

  const handleLogout = () => {
    authApi.logout()
    router.push('/login')
  }

  if (!checked) {
    return (
      <div className="admin-shell-loading">
        <Loader2 size={18} className="animate-spin" /> Đang kiểm tra quyền truy cập...
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand">
          <ShieldCheck size={19} />
          PipeVid Quản trị
        </div>
        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={14} /> Đăng xuất
        </button>
      </header>
      <main className="admin-main">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  )
}
