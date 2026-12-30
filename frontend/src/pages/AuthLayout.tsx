import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo'
import { LanguageToggle } from '../components/LanguageToggle'
import { useLanguage } from '../i18n/LanguageContext'

export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage()

  return (
    <div className="grid min-h-screen lg:grid-cols-12 bg-zinc-50">
      {/* Left dark editorial showcase (desktop) */}
      <div className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between bg-zinc-950 p-10 text-white">
        <Link to="/">
          <BrandLogo inverted />
        </Link>

        <div className="space-y-6">
          <div className="matte-card-dark max-w-xs rounded-2xl border border-white/10 p-6">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              <span>Karda</span>
              <span>QR • NFC</span>
            </div>
            <p className="mt-10 text-xl font-bold tracking-tight">Smart Identity</p>
            <p className="mt-1 text-xs text-zinc-400">{t.brandTagline}</p>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-zinc-400">{t.hero.subtitle}</p>
        </div>

        <p className="text-xs text-zinc-500">© {new Date().getFullYear()} Karda</p>
      </div>

      {/* Right form container */}
      <div className="flex flex-col lg:col-span-7">
        <div className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" className="lg:hidden">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="hidden lg:inline-flex text-xs font-semibold text-zinc-500 hover:text-zinc-950 transition"
          >
            ← {t.common.backHome}
          </Link>
          <LanguageToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  )
}
