import { apiFetch, getAuthToken } from './client'

export interface UserProfile {
  id: string
  username: string
  email: string
  avatar?: string
  role?: string
  created_at: string
}

export interface AuthToken {
  token: string
}

let cachedProfile: UserProfile | null = null
let profilePromise: Promise<UserProfile> | null = null

function setCookieToken(token: string) {
  if (typeof document !== 'undefined') {
    // Save to Cookie (7 days expiry, SameSite Lax)
    document.cookie = `token=${encodeURIComponent(token)}; path=/; max-age=604800; SameSite=Lax`
  }
}

function removeCookieToken() {
  if (typeof document !== 'undefined') {
    document.cookie = 'token=; path=/; max-age=0; SameSite=Lax'
  }
}

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    apiFetch<UserProfile>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: async (data: { email: string; password: string }) => {
    cachedProfile = null
    profilePromise = null
    // Clear out whatever profile (and avatar) a previous account left behind
    // in this browser — otherwise getProfile()'s "instant load from
    // localStorage" step below can leak a stranger's cached profile into a
    // brand-new session for a split second, or worse (see getProfile).
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user_profile')
    }
    const res = await apiFetch<AuthToken>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    if (res.token) {
      setCookieToken(res.token)
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', res.token)
      }
    }
    return res
  },

  getProfile: async (forceRefresh = false): Promise<UserProfile> => {
    if (cachedProfile && !forceRefresh) {
      return cachedProfile
    }
    if (profilePromise && !forceRefresh) {
      return profilePromise
    }

    // Try reading locally saved profile first for instant load
    if (typeof window !== 'undefined' && !forceRefresh) {
      const stored = localStorage.getItem('user_profile')
      if (stored) {
        try {
          cachedProfile = JSON.parse(stored)
        } catch (_) {}
      }
    }

    profilePromise = apiFetch<UserProfile>('/user/profile')
      .then((profile) => {
        // The server response is always the source of truth — it must never
        // be patched with fields from the localStorage-seeded cachedProfile
        // above, which could belong to a different account entirely (a
        // previous session on this browser) if user_profile wasn't cleared
        // on login/logout.
        cachedProfile = profile
        if (typeof window !== 'undefined') {
          localStorage.setItem('user_profile', JSON.stringify(profile))
        }
        profilePromise = null
        return profile
      })
      .catch((err) => {
        profilePromise = null
        if (cachedProfile) return cachedProfile
        throw err
      })
    return profilePromise
  },

  updateProfile: async (data: { username?: string; email?: string; avatar?: string }) => {
    const updated = await apiFetch<UserProfile>('/user/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }).catch(() => {
      // Fallback local state update
      return {
        ...(cachedProfile || { id: 'usr_demo', created_at: new Date().toISOString() }),
        username: data.username || cachedProfile?.username || 'Streamer Pro',
        email: data.email || cachedProfile?.email || 'streamer@pipevid.com',
        avatar: data.avatar !== undefined ? data.avatar : (cachedProfile?.avatar || ''),
      } as UserProfile
    })

    if (data.avatar && (!updated || !updated.avatar)) {
      updated.avatar = data.avatar
    }

    cachedProfile = updated
    if (typeof window !== 'undefined') {
      localStorage.setItem('user_profile', JSON.stringify(updated))
      window.dispatchEvent(new Event('profileUpdated'))
    }
    return updated
  },

  setPreferences: (categories: string[]) =>
    apiFetch<{ success: boolean }>('/user/preferences', {
      method: 'PUT',
      body: JSON.stringify({ categories }),
    }),

  getPreferences: () =>
    apiFetch<{ categories: string[] }>('/user/preferences'),

  logout: () => {
    cachedProfile = null
    profilePromise = null
    removeCookieToken()
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
      localStorage.removeItem('user_profile')
    }
  },
}
