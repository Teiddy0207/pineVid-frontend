'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Copy, ShieldCheck, ChevronRight, Radio } from 'lucide-react'
import { SectionTitle } from '@/src/components/common/section-title'

export function LiveSettings() {
  const router = useRouter()
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState('')

  return (
    <div className="content-view narrow">
      <button className="back-link" onClick={() => router.push('/dashboard')}>
        <ChevronLeft size={16} /> Back to studio
      </button>

      <div className="page-intro">
        <div>
          <p className="eyebrow">Streamer studio</p>
          <h1>Go live</h1>
          <p>Connect your encoder and start broadcasting.</p>
        </div>
        <span className="offline-pill">
          <i /> Not connected
        </span>
      </div>

      <div className="live-layout">
        <section className="studio-panel">
          <SectionTitle eyebrow="Connection details" title="Stream setup" />
          <p className="panel-description">
            Copy these details into OBS Studio or your preferred streaming software.
          </p>

          <div className="copy-field">
            <label>Server URL</label>
            <div>
              <code>rtmp://live.streamly.tv/app</code>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText('rtmp://live.streamly.tv/app')
                  setCopied('url')
                }}
              >
                <Copy size={15} /> {copied === 'url' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="copy-field">
            <label>
              Stream key{' '}
              <button
                className="show-key"
                onClick={() => setShowKey(!showKey)}
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </label>
            <div>
              <code>
                {showKey ? 'sk_live_8h2k_92md_71px' : '••••••••••••••••••••'}
              </code>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText('sk_live_8h2k_92md_71px')
                  setCopied('key')
                }}
              >
                <Copy size={15} /> {copied === 'key' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="obs-note">
            <ShieldCheck size={18} />
            <span>
              <strong>Keep your stream key private</strong>
              <small>Anyone with this key can stream to your channel.</small>
            </span>
          </div>
        </section>

        <aside className="studio-panel instructions">
          <span className="obs-logo">OBS</span>
          <h3>Using OBS Studio?</h3>
          <p>Set your service to Custom and paste the Server URL and Stream Key above.</p>
          <button className="outline-small">
            View OBS guide <ChevronRight size={14} />
          </button>
        </aside>
      </div>

      <button
        className="coral-button start-live"
        onClick={() => router.push('/dashboard')}
      >
        <Radio size={17} /> Start streaming
      </button>
    </div>
  )
}
