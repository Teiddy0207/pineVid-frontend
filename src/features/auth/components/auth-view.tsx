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

      if (role === 'streamer' || signup) {
        router.push('/dashboard')
      } else {
        router.push('/')
      }
    } catch (err: any) {
      console.error('Auth error:', err)
      setError(err.message || 'Authentication failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-view">
      <div className="auth-art">
        <div className="auth-orbit" />
        <div>
          <span className="eyebrow">A place for curiosity</span>
          <h1>
            Make space
            <br />
            <em>for more.</em>
          </h1>
          <p>Watch what moves you. Share what you know.</p>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-logo">
          <Sparkles size={20} /> PipeVid
        </div>
        <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
        <p>{signup ? 'Start watching or sharing your world.' : 'Continue where you left off.'}</p>

        {error && (
          <div style={{ color: '#ff6b6b', background: 'rgba(255, 107, 107, 0.1)', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', border: '1px solid rgba(255, 107, 107, 0.25)' }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ opacity: loading ? 0.7 : 1, pointerEvents: loading ? 'none' : 'auto', transition: 'opacity 0.2s' }}>
          {signup && (
            <label>
              Username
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
            Email address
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
            Password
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
              <span>I want to...</span>
              <button
                type="button"
                className={role === 'viewer' ? 'selected' : ''}
                onClick={() => setRole('viewer')}
                disabled={loading}
              >
                <Eye size={16} /> Watch streams
              </button>
              <button
                type="button"
                className={role === 'streamer' ? 'selected' : ''}
                onClick={() => setRole('streamer')}
                disabled={loading}
              >
                <Video size={16} /> Become a streamer
              </button>
            </div>
          )}
          <button className="coral-button auth-submit" type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> Processing...
              </>
            ) : signup ? (
              <>
                Create account <ChevronRight size={16} />
              </>
            ) : (
              <>
                Sign in <ChevronRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          {signup ? 'Already have an account?' : 'New to PipeVid?'}
          <button onClick={() => { setSignup(!signup); setError('') }} disabled={loading}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  )
}
