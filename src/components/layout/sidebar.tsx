'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Radio, Library, Upload, Users, ShieldCheck, Clapperboard } from 'lucide-react'
import { authApi } from '@/src/lib/api/auth'
import { getAuthToken } from '@/src/lib/api/client'

const NAV_ITEMS = [
  { href: '/', label: 'Khám phá', icon: Home, isActive: (p: string) => p === '/' },
  { href: '/reels', label: 'Reels', icon: Clapperboard, isActive: (p: string) => p === '/reels' },
  // Sổ từ vựng tạm ẩn khỏi giao diện (chỉ giữ phần dịch/tra từ trong phụ đề video).
  // Trang gốc nằm ở app/(public)/_vocabulary — bỏ dấu "_" để bật lại route.
  // { href: '/vocabulary', label: 'Sổ Từ Vựng EdTech', icon: BookOpen, isActive: (p: string) => p === '/vocabulary' },
  { href: '/live', label: 'Phát trực tiếp', icon: Radio, isActive: (p: string) => p === '/live' },
  { href: '/videos', label: 'Thư viện Studio', icon: Library, isActive: (p: string) => p === '/videos' },
  { href: '/upload', label: 'Tải lên', icon: Upload, isActive: (p: string) => p === '/upload' },
  { href: '/channels', label: 'Kênh', icon: Users, isActive: (p: string) => p === '/channels' },
]

export function Sidebar() {
  const pathname = usePathname()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    if (!getAuthToken()) {
      setIsAdmin(false)
      return
    }
    authApi
      .getProfile()
      .then((p) => setIsAdmin(p.role === 'admin'))
      .catch(() => setIsAdmin(false))
  }, [pathname])

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => (
          <Link key={href} href={href} className={isActive(pathname) ? 'active' : ''}>
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
        {isAdmin && (
          <Link href="/pipevidadmin" className={pathname === '/pipevidadmin' ? 'active' : ''}>
            <ShieldCheck size={18} />
            <span>Quản trị</span>
          </Link>
        )}
      </nav>
    </aside>
  )
}
