import { ArrowRight, Check, CheckCircle2, QrCode, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo'
import { CardVisualShowcase } from '../components/CardVisualShowcase'
import { LanguageToggle } from '../components/LanguageToggle'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'

export function LandingPage() {
  const { t } = useLanguage()
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-zinc-50/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex">
            <a href="#cards" className="hover:text-zinc-950 transition">
              {t.nav.cards}
            </a>
            <a href="#how-it-works" className="hover:text-zinc-950 transition">
              {t.nav.features}
            </a>
            <a href="#pricing" className="hover:text-zinc-950 transition">
              {t.nav.pricing}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageToggle />
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-zinc-800 transition"
              >
                {t.nav.dashboard}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex rounded-xl px-3.5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-200/70 transition"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-zinc-800 transition"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="cards" className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              {t.hero.badge}
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              {t.hero.title}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-1">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-zinc-950/15 hover:bg-zinc-800 transition"
              >
                {user ? t.nav.dashboard : t.hero.ctaPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-2xl border border-zinc-300 bg-white px-6 py-3.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition"
                >
                  {t.hero.ctaSecondary}
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {t.hero.trust1}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {t.hero.trust2}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {t.hero.trust3}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CardVisualShowcase />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-zinc-200 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold text-zinc-950 sm:text-4xl">{t.steps.title}</h2>
            <p className="mt-3 text-base text-zinc-600">{t.steps.subtitle}</p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: Smartphone, title: t.steps.s1Title, desc: t.steps.s1Desc },
              { icon: QrCode, title: t.steps.s2Title, desc: t.steps.s2Desc },
              { icon: ShieldCheck, title: t.steps.s3Title, desc: t.steps.s3Desc },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 transition hover:border-zinc-300"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-950 text-white">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-zinc-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing in FCFA */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-extrabold text-zinc-950 sm:text-4xl">{t.pricing.title}</h2>
          <p className="mt-3 text-base text-zinc-600">{t.pricing.subtitle}</p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {/* Free */}
          <div className="flex flex-col rounded-3xl border border-zinc-200 bg-white p-7">
            <h3 className="text-lg font-bold text-zinc-950">{t.pricing.freeName}</h3>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-zinc-950">{t.pricing.freePrice}</span>
              <span className="text-sm text-zinc-500">{t.pricing.freePeriod}</span>
            </div>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-zinc-600">
              {t.pricing.freeItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center justify-center rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-100 transition"
            >
              {t.pricing.cta}
            </Link>
          </div>

          {/* Pro */}
          <div className="relative flex flex-col rounded-3xl border-2 border-zinc-950 bg-zinc-950 p-7 text-white shadow-2xl shadow-zinc-950/20">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">{t.pricing.proName}</h3>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                {t.pricing.proBadge}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold">{t.pricing.proPrice}</span>
              <span className="text-sm text-zinc-400">{t.pricing.proPeriod}</span>
            </div>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-zinc-300">
              {t.pricing.proItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition"
            >
              {t.pricing.cta}
            </Link>
          </div>

          {/* Company */}
          <div className="flex flex-col rounded-3xl border border-zinc-200 bg-white p-7">
            <h3 className="text-lg font-bold text-zinc-950">{t.pricing.bizName}</h3>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-zinc-950">{t.pricing.bizPrice}</span>
              <span className="text-sm text-zinc-500">{t.pricing.bizPeriod}</span>
            </div>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-zinc-600">
              {t.pricing.bizItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center justify-center rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-100 transition"
            >
              {t.pricing.cta}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <BrandLogo />
          <p className="text-xs text-zinc-500">
            © {new Date().getFullYear()} Karda • {t.brandTagline}
          </p>
        </div>
      </footer>
    </div>
  )
}
