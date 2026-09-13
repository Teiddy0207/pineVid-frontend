import { config } from '@/src/lib/config'

const API_BASE_URL = config.apiUrl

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

function clearAuthToken() {
  if (typeof document !== 'undefined') {
    document.cookie = 'token=; Max-Age=0; path=/'
  }
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token')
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

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  try {
    const url = endpoint.startsWith('/') ? `${API_BASE_URL}${endpoint}` : `${API_BASE_URL}/${endpoint}`
    const response = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))

      // A 401 while we *did* attach a token means the session we thought was
      // valid just got rejected (expired/invalid JWT) — not merely "this
      // route requires login and we're anonymous". Previous code tried to
      // detect this per-call by string-matching "401" in the error message,
      // which never actually worked since the backend's JSON body carries a
      // human-readable reason ("invalid or expired token"), not the status
      // code. Handling it once, centrally, on the real response.status
      // fixes every caller at once. /auth/* is excluded: a failed login
      // attempt is not an expired session, and it has its own error UI.
      if (response.status === 401 && token && !endpoint.startsWith('/auth')) {
        clearAuthToken()
        redirectToLogin()
      }

      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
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
