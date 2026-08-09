import { apiFetch, getAuthToken } from './client'

export interface UserProfile {
  id: string
  username: string
  email: string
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
    profilePromise = apiFetch<UserProfile>('/user/profile')
      .then((profile) => {
        cachedProfile = profile
        profilePromise = null
        return profile
      })
      .catch((err) => {
        profilePromise = null
        throw err
      })
    return profilePromise
  },

  logout: () => {
    cachedProfile = null
    profilePromise = null
    removeCookieToken()
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
  },
}
