'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, Eye, Video, ChevronRight } from 'lucide-react'
import { Role } from '@/src/types'

export function AuthView() {
  const router = useRouter()
  const [signup, setSignup] = useState(false)
  const [role, setRole] = useState<Role>('viewer')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (role === 'streamer') {
      router.push('/dashboard')
    } else {
      router.push('/')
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
          <Sparkles size={18} /> streamly
        </div>
        <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
        <p>{signup ? 'Start watching or sharing your world.' : 'Continue where you left off.'}</p>

        <form onSubmit={handleSubmit}>
          <label>
            Email address
            <input type="email" placeholder="you@example.com" required />
          </label>
          <label>
            Password
            <input type="password" placeholder="••••••••" required />
          </label>
          {signup && (
            <div className="role-select">
              <span>I want to...</span>
              <button
                type="button"
                className={role === 'viewer' ? 'selected' : ''}
                onClick={() => setRole('viewer')}
              >
                <Eye size={16} /> Watch streams
              </button>
              <button
                type="button"
                className={role === 'streamer' ? 'selected' : ''}
                onClick={() => setRole('streamer')}
              >
                <Video size={16} /> Become a streamer
              </button>
            </div>
          )}
          <button className="coral-button auth-submit" type="submit">
            {signup ? 'Create account' : 'Sign in'} <ChevronRight size={16} />
          </button>
        </form>

        <div className="auth-switch">
          {signup ? 'Already have an account?' : 'New to streamly?'}
          <button onClick={() => setSignup(!signup)}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  )
}
