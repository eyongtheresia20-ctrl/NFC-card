import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DevEmailBanner } from '../components/DevEmailBanner'
import { useLanguage } from '../i18n/LanguageContext'
import { ApiClientError, authApi } from '../lib/api'
import { AuthLayout } from './AuthLayout'

export function ForgotPasswordPage() {
  const { lang, t } = useLanguage()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const [devUrl, setDevUrl] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSentMessage(null)
    setDevUrl(null)
    setSubmitting(true)
    try {
      const res = await authApi.forgotPassword(email, lang)
      setSentMessage(res.message)
      if (res.email_delivery?.dev_action_url) {
        setDevUrl(res.email_delivery.dev_action_url)
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t.common.errorFallback)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-zinc-950">{t.auth.forgotTitle}</h1>
        <p className="mt-1.5 text-sm text-zinc-600">{t.auth.forgotSubtitle}</p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {sentMessage && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {sentMessage}
            </div>
            {devUrl && <DevEmailBanner actionUrl={devUrl} />}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? t.common.loading : t.auth.forgotBtn}
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-semibold text-zinc-700 hover:text-zinc-950 hover:underline">
            ← {t.auth.backToLogin}
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
