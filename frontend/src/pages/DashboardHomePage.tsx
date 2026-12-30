import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  MailCheck,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DevEmailBanner } from '../components/DevEmailBanner'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import { ApiClientError, authApi, type HealthStatus } from '../lib/api'

export function DashboardHomePage() {
  const { t } = useLanguage()
  const { user, devActionUrl, setDevActionUrl } = useAuth()

  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [resending, setResending] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [resendError, setResendError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    authApi
      .health()
      .then((res) => {
        if (active) setHealth(res)
      })
      .catch(() => {
        if (active) setHealth({ status: 'degraded', service: 'karda-api', database: { connected: false } })
      })
    return () => {
      active = false
    }
  }, [])

  async function handleResendVerification() {
    setResending(true)
    setResendMessage(null)
    setResendError(null)
    try {
      const res = await authApi.resendVerification()
      setResendMessage(t.dashboard.resendSent)
      if (res.email_delivery?.dev_action_url) {
        setDevActionUrl(res.email_delivery.dev_action_url)
      }
    } catch (err) {
      setResendError(err instanceof ApiClientError ? err.message : t.common.errorFallback)
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
          {t.dashboard.hello} {user?.full_name}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t.dashboard.overviewSubtitle}</p>
      </div>

      {/* Email Verification Alert */}
      {user && !user.is_email_verified && (
        <div className="space-y-3 rounded-3xl border border-amber-200 bg-amber-50/80 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h2 className="text-sm font-bold text-amber-950">{t.dashboard.verifyAlertTitle}</h2>
                <p className="mt-0.5 text-xs text-amber-800">{t.dashboard.verifyAlertDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="shrink-0 rounded-xl bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 transition cursor-pointer"
            >
              {resending ? t.common.loading : t.dashboard.resendVerifyBtn}
            </button>
          </div>
          {resendMessage && <p className="text-xs font-semibold text-emerald-800">{resendMessage}</p>}
          {resendError && <p className="text-xs font-semibold text-red-700">{resendError}</p>}
          {devActionUrl && <DevEmailBanner actionUrl={devActionUrl} />}
        </div>
      )}

      {/* Live Status Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {t.dashboard.dbNameLabel}
            </span>
            <Database className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                health?.database.connected ? 'bg-emerald-500' : 'bg-zinc-300'
              }`}
            />
            <p className="text-base font-bold text-zinc-950">
              {health?.database.connected
                ? health.database.name || t.dashboard.dbConnected
                : t.common.loading}
            </p>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {health?.database.connected ? t.dashboard.dbConnected : t.dashboard.dbDisconnected}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {t.dashboard.emailStatusLabel}
            </span>
            <MailCheck className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            className={`mt-3 text-base font-bold ${
              user?.is_email_verified ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {user?.is_email_verified ? t.dashboard.verified : t.dashboard.unverified}
          </p>
          <p className="mt-1 truncate text-xs text-zinc-500">{user?.email}</p>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {t.dashboard.roleLabel}
            </span>
            <ShieldCheck className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-3 text-base font-bold text-zinc-950">{user?.role}</p>
          <p className="mt-1 text-xs text-zinc-500">
            {user?.preferred_language === 'fr' ? 'Français' : 'English'}
          </p>
        </div>
      </div>

      {/* Real Step 1 Checklist */}
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-zinc-950">{t.dashboard.readinessTitle}</h2>
          <Link
            to="/dashboard/settings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
          >
            {t.dashboard.manageSettings}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <ul className="mt-5 space-y-3 text-sm">
          <li className="flex items-center gap-3 text-zinc-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{t.dashboard.checkAccount}</span>
          </li>
          <li className="flex items-center gap-3 text-zinc-800">
            <CheckCircle2
              className={`h-5 w-5 shrink-0 ${
                user?.is_email_verified ? 'text-emerald-600' : 'text-zinc-300'
              }`}
            />
            <span className={user?.is_email_verified ? '' : 'text-zinc-500'}>
              {t.dashboard.checkEmail}
            </span>
          </li>
          <li className="flex items-center gap-3 text-zinc-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{t.dashboard.checkLanguage}</span>
          </li>
          <li className="flex items-center gap-3 text-zinc-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{t.dashboard.checkSessions}</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
