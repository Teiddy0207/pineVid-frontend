import { config } from '@/src/lib/config'

const API_BASE_URL = config.apiUrl

const REFRESH_TOKEN_KEY = 'refresh_token'
const DEVICE_ID_KEY = 'device_id'

export interface AuthTokens {
  token: string
  refresh_token?: string
  expires_in?: number
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null

  // 1. Check Document Cookie
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|; )\s*token\s*=\s*([^;]+)/)
    if (match) return decodeURIComponent(match[1])
  }

  // 2. Fallback to LocalStorage
  return localStorage.getItem('token')
}

// Reads the `exp` claim of a JWT without verifying it (the server does
// that) — only used to decide whether a refresh is worth attempting.
function tokenExpiresWithin(token: string, seconds: number): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now() + seconds * 1000
  } catch {
    return true
  }
}

function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

// Persists a freshly issued token pair (login or refresh). The cookie only
// mirrors the access token for the lifetime of the refresh token; the
// access token itself is short-lived (JWT_TOKEN_EXPIRY on the backend).
export function saveSession(tokens: AuthTokens) {
  if (typeof document !== 'undefined') {
    document.cookie = `token=${encodeURIComponent(tokens.token)}; path=/; max-age=604800; SameSite=Lax`
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', tokens.token)
    if (tokens.refresh_token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token)
    }
  }
}

export function clearSession() {
  if (typeof document !== 'undefined') {
    document.cookie = 'token=; Max-Age=0; path=/'
  }
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token')
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

// Stable per-browser identifier sent as X-Device-ID, so the backend's view
// dedup (IP + device, 60s) can tell apart different browsers behind one NAT
// instead of falling back to the User-Agent string.
export function getDeviceId(): string {
  if (typeof window === 'undefined') return ''
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(DEVICE_ID_KEY, id)
    }
    return id
  } catch {
    return ''
  }
}

// Sends an expired/invalid session to the login page, preserving where the
// user was so they land back there after signing in again. Guarded against
// firing while already on /login (no redirect loop) and against endpoints
// that aren't really "your session died" (see apiFetch below).
function redirectToLogin() {
  if (typeof window === 'undefined') return
  if (window.location.pathname.startsWith('/login')) return
  const next = window.location.pathname + window.location.search
  window.location.href = `/login?next=${encodeURIComponent(next)}`
}

// Single-flight refresh: when several requests hit 401 at once (a page
// firing parallel fetches right after the access token expired), they all
// wait on the same refresh instead of each spending — and thereby revoking —
// the one-time-use refresh token.
let refreshInFlight: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight

  const refreshToken = getRefreshToken()
  if (!refreshToken) return Promise.resolve(false)

  refreshInFlight = fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: 'no-store',
  })
    .then(async (res) => {
      if (!res.ok) return false
      const tokens: AuthTokens = await res.json()
      if (!tokens.token) return false
      saveSession(tokens)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null
    })

  return refreshInFlight
}

function buildHeaders(options: RequestInit, token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const deviceId = getDeviceId()
  if (deviceId) {
    headers['X-Device-ID'] = deviceId
  }
  return headers
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = endpoint.startsWith('/') ? `${API_BASE_URL}${endpoint}` : `${API_BASE_URL}/${endpoint}`
  const isAuthEndpoint = endpoint.startsWith('/auth')

  try {
    let token = getAuthToken()
    let response = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers: buildHeaders(options, token),
    })

    // A 401 while we *did* attach a token means the access token expired or
    // was rejected — not merely "this route requires login and we're
    // anonymous". Try one silent refresh and replay the request; only if
    // that fails is the session really over. /auth/* is excluded: a failed
    // login attempt is not an expired session, and it has its own error UI.
    if (response.status === 401 && token && !isAuthEndpoint) {
      // If another request already refreshed the session while this one was
      // in flight, just replay with the new token instead of refreshing
      // (and rotating the refresh token) yet again.
      const alreadyRefreshed = getAuthToken() !== token
      if (alreadyRefreshed || (await refreshSession())) {
        token = getAuthToken()
        response = await fetch(url, {
          cache: 'no-store',
          ...options,
          headers: buildHeaders(options, token),
        })
      }
      if (response.status === 401) {
        clearSession()
        redirectToLogin()
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
    }

    // 204 No Content (e.g. DELETE, logout) has no JSON body.
    if (response.status === 204) {
      return undefined as T
    }

    return response.json()
  } catch (err: any) {
    if (err.message && (err.message.includes('404') || err.message === 'Failed to fetch' || err.name === 'TypeError')) {
      console.info(`[apiFetch] Backend at ${endpoint} offline or returned fallback, using client mock mode.`)
    } else {
      console.warn(`[apiFetch] Request to ${endpoint} failed:`, err.message || err)
    }
    throw err
  }
}

// Opens a Server-Sent Events stream under the API base URL. Browser
// EventSource can't send an Authorization header, so for `auth: true` the
// access token is passed as ?token= (the backend only accepts that on
// /events/* routes). The browser's built-in reconnect would keep re-sending
// the same — possibly expired — token forever, so on error the connection
// is closed, the session refreshed if needed, and reopened with backoff.
// Returns a function that closes the stream for good.
export function openEventStream(
  path: string,
  handlers: { onMessage: (event: MessageEvent) => void; onOpen?: () => void },
  opts: { auth?: boolean } = {}
): () => void {
  let source: EventSource | null = null
  let closed = false
  let retryDelay = 1000
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  const connect = () => {
    if (closed) return

    let url = `${API_BASE_URL}${path}`
    if (opts.auth) {
      const token = getAuthToken()
      if (!token) return
      url += `${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
    }

    source = new EventSource(url)
    source.onopen = () => {
      retryDelay = 1000
      handlers.onOpen?.()
    }
    source.onmessage = handlers.onMessage
    source.onerror = () => {
      source?.close()
      source = null
      if (closed) return

      retryTimer = setTimeout(async () => {
        // Only spend the refresh token when the access token is actually
        // (about to be) expired — not on every network blip.
        const token = getAuthToken()
        if (opts.auth && token && tokenExpiresWithin(token, 30)) {
          if (!(await refreshSession())) return
        }
        connect()
      }, retryDelay)
      retryDelay = Math.min(retryDelay * 2, 30000)
    }
  }

  connect()

  return () => {
    closed = true
    if (retryTimer) clearTimeout(retryTimer)
    source?.close()
  }
}
