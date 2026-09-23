'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, Eye, Video, ChevronRight, AlertCircle, Loader2 } from 'lucide-react'
import { Role } from '@/src/types'
import { authApi } from '@/src/lib/api/auth'

export function AuthView() {
  const router = useRouter()
  const [signup, setSignup] = useState(false)
  const [role, setRole] = useState<Role>('viewer')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (signup) {
        const uName = username || email.split('@')[0]
        await authApi.register({ username: uName, email, password })
        await authApi.login({ email, password })
      } else {
        await authApi.login({ email, password })
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('userEmail', email)
      }

      // Return to the page that sent us here (apiFetch appends ?next= when a
      // session expires). Only same-site paths are honoured — "//evil.com"
      // or absolute URLs would turn this into an open redirect.
      const next = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('next') : null
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null
      const dest = safeNext || (role === 'streamer' ? '/dashboard' : '/')
      if (signup) {
        router.push(`/onboarding/categories?next=${encodeURIComponent(dest)}`)
      } else {
        router.push(dest)
      }
    } catch (err: any) {
      console.error('Auth error:', err)
      setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin đăng nhập của bạn.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-wrapper">
      <div className="auth-bg-glow-1" />
      <div className="auth-bg-glow-2" />

      <div className="auth-view">
        <div className="auth-light-sweep" />

        <div className="auth-art">
          <div className="auth-orbit" />
          <div className="auth-orbit-secondary" />

          <div className="auth-art-top auth-stagger-1">
            <div className="auth-art-brand">
              <Sparkles size={18} className="sparkle-icon" /> PipeVid Studio
            </div>
            <div className="auth-art-stat">
              <span className="live-status-dot">
                <span className="live-status-ping" />
              </span>
              <span>12,4k người xem trực tiếp</span>
            </div>
          </div>

          <div className="auth-art-content">
            <span className="eyebrow auth-stagger-2">
              <span className="live-status-dot">
                <span className="live-status-ping" />
              </span>
              Một nơi cho sự tò mò
            </span>
            <h1 className="auth-stagger-3">
              Tạo không gian
              <br />
              <em className="glow-coral">cho nhiều điều hơn.</em>
            </h1>
            <p className="auth-stagger-4">Xem những gì làm bạn rung động. Chia sẻ những gì bạn biết.</p>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-logo glow-coral auth-stagger-1">
            <Sparkles size={20} className="sparkle-icon" /> PipeVid
            <span className="live-badge">
              <span className="live-status-dot">
                <span className="live-status-ping" />
              </span>
              TRỰC TIẾP
            </span>
          </div>

          <h2 className="auth-stagger-2">{signup ? 'Tạo tài khoản của bạn' : 'Chào mừng trở lại'}</h2>
          <p className="auth-stagger-3">{signup ? 'Bắt đầu xem hoặc chia sẻ thế giới của bạn.' : 'Tiếp tục từ nơi bạn đã dừng lại.'}</p>

          {/* Social buttons with hover lift */}
          <div className="social-buttons auth-stagger-4">
            <button type="button" className="social-btn" onClick={() => alert('Demo: Đăng nhập Google')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
              </svg>
              <span>Google</span>
            </button>
            <button type="button" className="social-btn" onClick={() => alert('Demo: Đăng nhập Facebook')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              <span>Facebook</span>
            </button>
          </div>

          <div className="auth-divider auth-stagger-4">
            <span>hoặc tiếp tục với email</span>
          </div>

          {error && (
            <div style={{ color: '#ff6b6b', background: 'rgba(255, 107, 107, 0.1)', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', border: '1px solid rgba(255, 107, 107, 0.25)' }}>
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-stagger-5" style={{ opacity: loading ? 0.7 : 1, pointerEvents: loading ? 'none' : 'auto', transition: 'opacity 0.2s' }}>
            {signup && (
              <label>
                Tên người dùng
                <input
                  type="text"
                  placeholder="streamer_pro"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                />
              </label>
            )}
            <label>
              Địa chỉ email
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </label>
            <label>
              Mật khẩu
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </label>
            {signup && (
              <div className="role-select">
                <span>Tôi muốn...</span>
                <button
                  type="button"
                  className={role === 'viewer' ? 'selected' : ''}
                  onClick={() => setRole('viewer')}
                  disabled={loading}
                >
                  <Eye size={16} /> Xem stream
                </button>
                <button
                  type="button"
                  className={role === 'streamer' ? 'selected' : ''}
                  onClick={() => setRole('streamer')}
                  disabled={loading}
                >
                  <Video size={16} /> Trở thành streamer
                </button>
              </div>
            )}
            <button className="coral-button auth-submit" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> Đang xử lý...
                </>
              ) : signup ? (
                <>
                  Đăng ký <ChevronRight size={16} />
                </>
              ) : (
                <>
                  Đăng nhập <ChevronRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="auth-switch auth-stagger-6">
            {signup ? 'Đã có tài khoản?' : 'Mới đến với PipeVid?'}
            <button onClick={() => { setSignup(!signup); setError('') }} disabled={loading}>
              {signup ? 'Đăng nhập' : 'Đăng ký'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

