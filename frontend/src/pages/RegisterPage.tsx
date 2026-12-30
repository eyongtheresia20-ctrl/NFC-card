import { Check, Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import { ApiClientError } from '../lib/api'
import { AuthLayout } from './AuthLayout'

export function RegisterPage() {
  const { lang, t } = useLanguage()
  const { register } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'fr'>(lang)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const hasLength = password.length >= 8
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await register({
        full_name: fullName,
        email,
        password,
        preferred_language: preferredLanguage,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
        if (err.fields) setFieldErrors(err.fields)
      } else {
        setError(t.common.errorFallback)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-zinc-950">{t.auth.createAccount}</h1>
        <p className="mt-1.5 text-sm text-zinc-600">{t.auth.registerSubtitle}</p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.fullName}
            </label>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.auth.fullNamePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
            />
            {fieldErrors.full_name && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.full_name}</p>
            )}
          </div>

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
            {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.password}
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <span className={`inline-flex items-center gap-1 ${hasLength ? 'text-emerald-700' : 'text-zinc-400'}`}>
                <Check className="h-3.5 w-3.5" />
                {t.auth.pwRuleLength}
              </span>
              <span className={`inline-flex items-center gap-1 ${hasLetterAndNumber ? 'text-emerald-700' : 'text-zinc-400'}`}>
                <Check className="h-3.5 w-3.5" />
                {t.auth.pwRuleMix}
              </span>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {t.auth.languagePref}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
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
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition cursor-pointer ${
                    preferredLanguage === opt.code
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? t.common.loading : t.auth.registerBtn}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          {t.auth.hasAccount}{' '}
          <Link to="/login" className="font-semibold text-zinc-950 hover:underline">
            {t.auth.signInLink}
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
