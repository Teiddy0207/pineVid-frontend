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

