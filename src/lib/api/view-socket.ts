import { config } from '@/src/lib/config'

// One frame of GET /v1/ws/videos/:id/views: the video's total views and the
// server time (Unix ms) of the view that produced it.
export interface ViewUpdate {
  video_id: string
  total_views: number
  ts: number
}

// Opens the live view counter of a video over WebSocket and calls onUpdate
// for every frame (the first one arrives right after connecting). A dropped
// connection is reopened with backoff. Returns a function that closes it for
// good. The URL is derived from NEXT_PUBLIC_API_URL (http→ws, https→wss).
export function subscribeViewCount(videoId: string, onUpdate: (u: ViewUpdate) => void): () => void {
  const wsBase = config.apiUrl.replace(/^http/, 'ws')
  const url = `${wsBase}/ws/videos/${encodeURIComponent(videoId)}/views`

  let socket: WebSocket | null = null
  let closed = false
  let retryDelay = 1000
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  const connect = () => {
    if (closed || typeof WebSocket === 'undefined') return

    socket = new WebSocket(url)
    socket.onopen = () => {
      retryDelay = 1000
    }
    socket.onmessage = (event) => {
      try {
        const update = JSON.parse(event.data) as ViewUpdate
        if (typeof update.total_views === 'number') onUpdate(update)
      } catch {
        // ignore malformed frames
      }
    }
    socket.onclose = () => {
      socket = null
      if (closed) return
      retryTimer = setTimeout(connect, retryDelay)
      retryDelay = Math.min(retryDelay * 2, 30000)
    }
  }

  connect()

  return () => {
    closed = true
    if (retryTimer) clearTimeout(retryTimer)
    socket?.close()
  }
}
