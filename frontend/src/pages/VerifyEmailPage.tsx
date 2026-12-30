import { CheckCircle2, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import { ApiClientError, authApi } from '../lib/api'
import { AuthLayout } from './AuthLayout'

export function VerifyEmailPage() {
  const { t } = useLanguage()
  const { setUser, setDevActionUrl } = useAuth()
  const [params] = useSearchParams()
  const token = params.get('token') || ''

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState<string>('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage(t.auth.verifiedFailed)
      return
    }
    let active = true
    authApi
      .verifyEmail(token)
      .then((res) => {
        if (!active) return
        setStatus('success')
        setUser(res.user)
        setDevActionUrl(null)
      })
      .catch((err) => {
        if (!active) return
        setStatus('error')
        setMessage(err instanceof ApiClientError ? err.message : t.auth.verifiedFailed)
      })
    return () => {
      active = false
    }
  }, [token, setUser, setDevActionUrl, t.auth.verifiedFailed])

  return (
    <AuthLayout>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 text-center shadow-sm">
        <h1 className="text-2xl font-extrabold text-zinc-950">{t.auth.verifyTitle}</h1>

        {status === 'loading' && (
          <div className="mt-6 flex flex-col items-center gap-3 text-sm text-zinc-600">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950" />
            <p>{t.auth.verifying}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="mt-6 flex flex-col items-center gap-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            <p className="text-sm font-medium text-zinc-700">{t.auth.verifiedSuccess}</p>
            <Link
              to="/dashboard"
              className="mt-2 inline-flex items-center justify-center rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 transition"
            >
              {t.auth.goToDashboard}
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="mt-6 flex flex-col items-center gap-4">
            <XCircle className="h-12 w-12 text-red-500" />
            <p className="text-sm text-red-700">{message || t.auth.verifiedFailed}</p>
            <Link
              to="/login"
              className="mt-2 inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 transition"
            >
              {t.auth.backToLogin}
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  )
}
