const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/v1'

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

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
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
    }

    return response.json()
  } catch (err: any) {
    if (err.message && (err.message.includes('404') || err.message === 'Failed to fetch' || err.name === 'TypeError')) {
      // Quiet log for offline backend or 404 fallbacks
      console.info(`[apiFetch] Backend at ${endpoint} offline or returned fallback, using client mock mode.`)
    } else {
      console.warn(`[apiFetch] Request to ${endpoint} failed:`, err.message || err)
    }
    throw err
  }
}
