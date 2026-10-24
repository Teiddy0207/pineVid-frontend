'use client'

import { useEffect, useState } from 'react'
import { config } from '@/src/lib/config'
import { apiFetch, getAuthToken } from '@/src/lib/api/client'

interface Presence { broadcast: string; viewers_count: number; type?: string }

// Heartbeats represent presence in the live room (including paused playback).
export function useLiveViewers(id?: string, isLive?: boolean, startedAt?: string) {
  const [count, setCount] = useState<number | undefined>()
  useEffect(() => {
    setCount(undefined)
    if (!id || !isLive) return
    const tabId = crypto.randomUUID()
    let guestId = crypto.randomUUID()
    try {
      const stored = localStorage.getItem('pipevid-live-viewer')
      if (stored) guestId = stored
      else localStorage.setItem('pipevid-live-viewer', guestId)
    } catch { /* Storage may be disabled; this tab remains a guest session. */ }
    const path = `/live/streams/${encodeURIComponent(id)}/presence`
    let broadcast = ''
    let disposed = false
    let pending = false
    const abort = new AbortController()
    const leave = () => {
      if (!broadcast) return
      const token = getAuthToken()
      void fetch(`${config.apiUrl}${path}`, {
        method: 'DELETE', keepalive: true,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ tab_id: tabId, viewer_id: guestId, broadcast }),
      }).catch(() => {})
    }
    const heartbeat = async () => {
      if (disposed || pending) return
      pending = true
      try {
        const result = await apiFetch<Presence>(path, {
          method: 'POST', signal: abort.signal,
          body: JSON.stringify({ tab_id: tabId, viewer_id: guestId }),
        })
        broadcast = result.broadcast
        // An aborted request may have reached Redis; remove its tab if its
        // response arrives after navigation. Timeout remains the fallback.
        if (disposed) leave()
      } catch { /* Expiry handles network loss; never invent a local count. */ }
      finally { pending = false }
    }
    const events = new EventSource(`${config.apiUrl}/live/streams/${encodeURIComponent(id)}/viewers`)
    events.onmessage = (event) => {
      if (disposed) return
      try {
        const data: Presence = JSON.parse(event.data)
        if (data.type === 'ended') {
          setCount(0)
          disposed = true
          clearInterval(timer)
          events.close()
          return
        }
        if (data.type === 'unavailable') return
        if (Number.isSafeInteger(data.viewers_count) && data.viewers_count >= 0) setCount(data.viewers_count)
      } catch { /* Ignore malformed events. */ }
    }
    void heartbeat()
    const timer = setInterval(() => void heartbeat(), 15000)
    const onPageHide = () => { disposed = true; clearInterval(timer); events.close(); leave() }
    // BFCache restores do not rerun effects; resume by loading current live state.
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload() }
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      disposed = true
      clearInterval(timer)
      abort.abort()
      events.close()
      leave()
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [id, isLive, startedAt])
  return isLive ? count : 0
}
