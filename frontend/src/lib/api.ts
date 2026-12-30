export interface User {
  id: string
  full_name: string
  email: string
  role: 'USER' | 'SUPER_ADMIN'
  preferred_language: 'en' | 'fr'
  is_email_verified: boolean
  is_active: boolean
  created_at: string | null
  last_login_at: string | null
}

export interface EmailDelivery {
  delivered_via: 'smtp' | 'dev_outbox'
  dev_action_url?: string
}

export interface SessionItem {
  id: string
  user_agent: string
  ip_address: string
  created_at: string
  expires_at: string
  is_current: boolean
}

export interface HealthStatus {
  status: 'ok' | 'degraded'
  service: string
  database: {
    connected: boolean
    name?: string
  }
}

export class ApiClientError extends Error {
  status: number
  code: string
  fields?: Record<string, string>

  constructor(message: string, status: number, code: string, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

let inMemoryAccessToken: string | null = null
let refreshInFlight: Promise<string | null> | null = null

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken
}

async function rawRequest<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  const token = tokenOverride !== undefined ? tokenOverride : inMemoryAccessToken
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  })

  const text = await res.text()
  const json = text ? JSON.parse(text) : {}

  if (!res.ok) {
    const errObj = json?.error || {}
    throw new ApiClientError(
      errObj.message || 'Request failed.',
      res.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.fields,
    )
  }

  return json as T
}

export async function silentRefreshToken(): Promise<{ user: User; access_token: string } | null> {
  if (!refreshInFlight) {
    refreshInFlight = rawRequest<{ user: User; access_token: string }>(
      '/api/auth/refresh',
      { method: 'POST' },
      null,
    )
      .then((res) => {
        setAccessToken(res.access_token)
        return res.access_token
      })
      .catch(() => {
        setAccessToken(null)
        return null
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  const newToken = await refreshInFlight
  if (!newToken) return null
  const me = await rawRequest<{ user: User }>('/api/auth/me', { method: 'GET' }, newToken)
  return { user: me.user, access_token: newToken }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true,
): Promise<T> {
  try {
    return await rawRequest<T>(path, options)
  } catch (err) {
    if (
      retryOnAuth &&
      err instanceof ApiClientError &&
      err.status === 401 &&
      (err.code === 'TOKEN_EXPIRED' || err.code === 'UNAUTHORIZED') &&
      !path.startsWith('/api/auth/login') &&
      !path.startsWith('/api/auth/register') &&
      !path.startsWith('/api/auth/refresh')
    ) {
      const refreshed = await silentRefreshToken()
      if (refreshed?.access_token) {
        return rawRequest<T>(path, options, refreshed.access_token)
      }
    }
    throw err
  }
}

export const authApi = {
  health: () => apiFetch<HealthStatus>('/api/health', { method: 'GET' }, false),
  register: (body: {
    full_name: string
    email: string
    password: string
    preferred_language: 'en' | 'fr'
  }) =>
    apiFetch<{ user: User; access_token: string; email_delivery?: EmailDelivery }>(
      '/api/auth/register',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    ),
  login: (body: { email: string; password: string }) =>
    apiFetch<{ user: User; access_token: string }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    ),
  logout: () => apiFetch<{ message: string }>('/api/auth/logout', { method: 'POST' }, false),
  logoutAll: () => apiFetch<{ message: string }>('/api/auth/logout-all', { method: 'POST' }),
  verifyEmail: (token: string) =>
    apiFetch<{ message: string; user: User }>(
      '/api/auth/verify-email',
      { method: 'POST', body: JSON.stringify({ token }) },
      false,
    ),
  resendVerification: () =>
    apiFetch<{ message: string; email_delivery?: EmailDelivery }>(
      '/api/auth/resend-verification',
      { method: 'POST' },
    ),
  forgotPassword: (email: string, preferred_language: 'en' | 'fr') =>
    apiFetch<{ message: string; email_delivery?: EmailDelivery }>(
      '/api/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email, preferred_language }) },
      false,
    ),
  resetPassword: (token: string, new_password: string) =>
    apiFetch<{ message: string }>(
      '/api/auth/reset-password',
      { method: 'POST', body: JSON.stringify({ token, new_password }) },
      false,
    ),
  me: () => apiFetch<{ user: User }>('/api/auth/me', { method: 'GET' }),
  updateMe: (body: {
    full_name?: string
    email?: string
    preferred_language?: 'en' | 'fr'
  }) =>
    apiFetch<{ user: User; email_delivery?: EmailDelivery }>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  changePassword: (body: { current_password: string; new_password: string }) =>
    apiFetch<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  sessions: () => apiFetch<{ sessions: SessionItem[] }>('/api/auth/sessions', { method: 'GET' }),
  revokeSession: (sessionId: string) =>
    apiFetch<{ message: string }>(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' }),
}
