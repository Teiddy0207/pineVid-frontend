import { apiFetch } from './client'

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
    if (res.token && typeof window !== 'undefined') {
      localStorage.setItem('token', res.token)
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
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
  },
}
