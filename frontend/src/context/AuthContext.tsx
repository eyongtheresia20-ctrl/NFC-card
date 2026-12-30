import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import {
  authApi,
  setAccessToken,
  silentRefreshToken,
  type EmailDelivery,
  type User,
} from '../lib/api'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  devActionUrl: string | null
  setDevActionUrl: (url: string | null) => void
  login: (email: string, password: string) => Promise<User>
  register: (payload: {
    full_name: string
    email: string
    password: string
    preferred_language: 'en' | 'fr'
  }) => Promise<{ user: User; email_delivery?: EmailDelivery }>
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
  refreshUser: () => Promise<User | null>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLang } = useLanguage()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [devActionUrl, setDevActionUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    silentRefreshToken()
      .then((res) => {
        if (!active) return
        if (res?.user) {
          setUser(res.user)
          setLang(res.user.preferred_language)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [setLang])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password })
      setAccessToken(res.access_token)
      setUser(res.user)
      setLang(res.user.preferred_language)
      return res.user
    },
    [setLang],
  )

  const register = useCallback(
    async (payload: {
      full_name: string
      email: string
      password: string
      preferred_language: 'en' | 'fr'
    }) => {
      const res = await authApi.register(payload)
      setAccessToken(res.access_token)
      setUser(res.user)
      setLang(res.user.preferred_language)
      if (res.email_delivery?.dev_action_url) {
        setDevActionUrl(res.email_delivery.dev_action_url)
      }
      return { user: res.user, email_delivery: res.email_delivery }
    },
    [setLang],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setAccessToken(null)
      setUser(null)
      setDevActionUrl(null)
    }
  }, [])

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll()
    } finally {
      setAccessToken(null)
      setUser(null)
      setDevActionUrl(null)
    }
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.me()
      setUser(res.user)
      return res.user
    } catch {
      return null
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        devActionUrl,
        setDevActionUrl,
        login,
        register,
        logout,
        logoutAll,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
