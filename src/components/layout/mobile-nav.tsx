import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Sparkles, X, Home, Users, UserRound, Video, Eye, LogOut, LogIn, Radio, Tv, Upload, Clapperboard } from 'lucide-react'
import { Role } from '@/src/types'
import { authApi } from '@/src/lib/api/auth'
import { getAuthToken } from '@/src/lib/api/client'
import { useRouter } from 'next/navigation'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  role: Role
  setRole: (role: Role) => void
}

export function MobileNav({ open, onClose, role, setRole }: MobileNavProps) {
  const router = useRouter()
  const isStudio = role === 'streamer'
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    const token = getAuthToken()
    setIsLoggedIn(!!token)
  }, [open])

  const handleLogout = () => {
    authApi.logout()
    setIsLoggedIn(false)
    onClose()
    router.push('/login')
  }

  return (
    <>
      <div
        className={`mobile-nav-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
      />
      <aside className={`mobile-nav ${open ? 'open' : ''}`}>
        <div className="mobile-nav-head">
          <span className="wordmark">
            <span>
              <Sparkles size={17} />
            </span>
            PipeVid
          </span>
          <button onClick={onClose} aria-label="Đóng menu">
            <X size={20} />
          </button>
        </div>

        <div className="mobile-nav-links">
          <Link href="/" onClick={onClose}>
            <Home size={17} /> Khám phá
          </Link>
          <Link href="/reels" onClick={onClose}>
            <Clapperboard size={17} /> Reels
          </Link>
          <Link href="/live" onClick={onClose} className="text-rose-400 font-bold flex items-center gap-2">
            <Radio size={17} className="animate-pulse text-rose-500" /> Phát trực tiếp (Studio Streamer)
          </Link>
          <Link href="/live/1" onClick={onClose}>
            <Tv size={17} /> Phòng phát trực tiếp
          </Link>
          <Link href="/upload" onClick={onClose}>
            <Upload size={17} /> Tải video lên
          </Link>
          <Link href="/channels" onClick={onClose}>
            <Users size={17} /> Kênh
          </Link>
          <Link href={isStudio ? '/dashboard' : '/profile'} onClick={onClose}>
            <UserRound size={17} /> {isStudio ? 'Bảng điều khiển Studio' : 'Hồ sơ của bạn'}
          </Link>
        </div>

        <div className="mobile-nav-footer" style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', background: 'var(--muted)', padding: '4px', borderRadius: '8px' }}>
            <button
              style={{ flex: 1, padding: '8px', borderRadius: '6px', border: 0, background: !isStudio ? 'var(--card)' : 'transparent', color: !isStudio ? '#fff' : 'var(--muted-foreground)', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}
              onClick={() => { setRole('viewer'); onClose(); router.push('/') }}
            >
              <Eye size={14} /> Người xem
            </button>
            <button
              style={{ flex: 1, padding: '8px', borderRadius: '6px', border: 0, background: isStudio ? 'var(--card)' : 'transparent', color: isStudio ? '#fff' : 'var(--muted-foreground)', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}
              onClick={() => { setRole('streamer'); onClose(); router.push('/dashboard') }}
            >
              <Video size={14} /> Người phát
            </button>
          </div>

          {isLoggedIn ? (
            <button
              onClick={handleLogout}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,107,107,0.3)', background: 'rgba(255,107,107,0.1)', color: '#ff6b6b', fontSize: '12px', fontWeight: 600, width: '100%', cursor: 'pointer' }}
            >
              <LogOut size={16} /> Đăng xuất
            </button>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', borderRadius: '8px', background: '#ff4757', color: '#fff', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}
            >
              <LogIn size={16} /> Đăng nhập
            </Link>
          )}
        </div>
      </aside>
    </>
  )
}
