'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Tv, BookOpen, Radio, Library, Upload, Users } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/', label: 'Discover', icon: Home, isActive: (p: string) => p === '/' },
  { href: '/live/1', label: 'Live Room', icon: Tv, isActive: (p: string) => p.startsWith('/live/') },
  { href: '/vocabulary', label: 'Sổ Từ Vựng EdTech', icon: BookOpen, isActive: (p: string) => p === '/vocabulary' },
  { href: '/live', label: 'Go Live', icon: Radio, isActive: (p: string) => p === '/live' },
  { href: '/videos', label: 'Studio Library', icon: Library, isActive: (p: string) => p === '/videos' },
  { href: '/upload', label: 'Upload', icon: Upload, isActive: (p: string) => p === '/upload' },
  { href: '/channels', label: 'Channels', icon: Users, isActive: (p: string) => p === '/channels' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => (
          <Link key={href} href={href} className={isActive(pathname) ? 'active' : ''}>
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  )
}
