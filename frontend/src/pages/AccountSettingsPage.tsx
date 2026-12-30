import { Laptop, Shield, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { DevEmailBanner } from '../components/DevEmailBanner'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import { ApiClientError, authApi, type SessionItem } from '../lib/api'

export function AccountSettingsPage() {
  const { t, setLang } = useLanguage()
  const { user, setUser, setDevActionUrl, devActionUrl, logoutAll } = useAuth()
  const navigate = useNavigate()

  // Profile form state
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'fr'>(
    user?.preferred_language || 'en',
  )
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwSuccess, setPwSuccess] = useState<string | null>(null)
  const [pwError, setPwError] = useState<string | null>(null)

  // Sessions state
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true)
    try {
      const res = await authApi.sessions()
      setSessions(res.sessions)
    } finally {
      setSessionsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setProfileError(null)
    setProfileSuccess(null)
    setProfileSaving(true)
    try {
      const res = await authApi.updateMe({
        full_name: fullName,
        email,
        preferred_language: preferredLanguage,
      })
      setUser(res.user)
      setLang(res.user.preferred_language)
      setProfileSuccess(t.settings.savedSuccess)
      if (res.email_delivery?.dev_action_url) {
        setDevActionUrl(res.email_delivery.dev_action_url)
      }
    } catch (err) {
      setProfileError(err instanceof ApiClientError ? err.message : t.common.errorFallback)
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setPwError(null)
    setPwSuccess(null)
    if (newPassword !== confirmPassword) {
      setPwError(t.auth.pwMismatch)
      return
    }
    setPwSaving(true)
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwSuccess(t.settings.passwordChanged)
      await loadSessions()
    } catch (err) {
      setPwError(err instanceof ApiClientError ? err.message : t.common.errorFallback)
    } finally {
      setPwSaving(false)
    }
  }

  async function handleRevokeSession(id: string) {
    await authApi.revokeSession(id)
    await loadSessions()
  }

  async function handleLogoutAll() {
    await logoutAll()
    navigate('/login', { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-950">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-zinc-600">{t.settings.subtitle}</p>
      </div>

      {/* Account Info */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs">
        <h2 className="text-base font-bold text-zinc-950">{t.settings.profileSection}</h2>

        {profileSuccess && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {profileSuccess}
          </div>
        )}
        {profileError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {profileError}
          </div>
        )}
        {devActionUrl && user && !user.is_email_verified && (
          <div className="mt-4">
            <DevEmailBanner actionUrl={devActionUrl} />
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {t.auth.fullName}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {t.auth.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
              <p className="mt-1 text-[11px] text-zinc-500">{t.settings.emailReverifyNote}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.languagePref}
            </label>
            <div className="mt-1.5 inline-flex rounded-xl border border-zinc-200 p-1">
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'fr', label: 'Français' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setPreferredLanguage(opt.code)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    preferredLanguage === opt.code
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 transition cursor-pointer"
          >
            {profileSaving ? t.common.loading : t.settings.saveChanges}
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-zinc-700" />
          <h2 className="text-base font-bold text-zinc-950">{t.settings.passwordSection}</h2>
        </div>

        {pwSuccess && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {pwSuccess}
          </div>
        )}
        {pwError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {pwError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.currentPassword}
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {t.auth.newPassword}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {t.auth.confirmPassword}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={pwSaving}
            className="rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 transition cursor-pointer"
          >
            {pwSaving ? t.common.loading : t.settings.changePasswordBtn}
          </button>
        </form>
      </section>

      {/* Active Sessions */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-zinc-950">{t.settings.sessionsSection}</h2>
            <p className="text-xs text-zinc-500">{t.settings.sessionsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleLogoutAll}
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition cursor-pointer"
          >
            {t.settings.logoutAllBtn}
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {sessionsLoading ? (
            <p className="text-sm text-zinc-500">{t.common.loading}</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.settings.noSessions}</p>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 px-4 py-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs font-semibold text-zinc-900">
                        {session.user_agent}
                      </p>
                      {session.is_current && (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {t.settings.currentDevice}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      IP: {session.ip_address} • {new Date(session.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                {!session.is_current && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(session.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.settings.revokeBtn}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
