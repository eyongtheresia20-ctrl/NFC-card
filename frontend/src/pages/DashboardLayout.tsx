import {
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Palette,
  QrCode,
  Settings,
  UserCircle2,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo'
import { LanguageToggle } from '../components/LanguageToggle'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'

export function DashboardLayout() {
  const { t } = useLanguage()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const activeNav = [
    { to: '/dashboard', label: t.dashboard.overview, icon: LayoutDashboard, end: true },
    { to: '/dashboard/settings', label: t.dashboard.settings, icon: Settings, end: false },
  ]

  const upcomingModules = [
    { label: t.dashboard.step2Profile, icon: UserCircle2 },
    { label: t.dashboard.step3Designer, icon: Palette },
    { label: t.dashboard.step4Cards, icon: QrCode },
    { label: t.dashboard.step6Company, icon: Building2 },
    { label: t.dashboard.step7Billing, icon: CreditCard },
  ]

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 pb-20 lg:pb-0">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:border-r lg:border-zinc-200 lg:bg-white lg:p-5">
          <div className="flex items-center justify-between">
            <BrandLogo />
          </div>

          <nav className="mt-8 space-y-1">
            {activeNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-zinc-950 text-white shadow-xs'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Transparent roadmap indicator (non-clickable labels, no fake buttons) */}
          <div className="mt-8 border-t border-zinc-100 pt-5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {t.dashboard.comingSoonGroup}
            </p>
            <div className="mt-2 space-y-1">
              {upcomingModules.map((mod) => (
                <div
                  key={mod.label}
                  className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-400 select-none"
                >
                  <span className="flex items-center gap-2.5">
                    <mod.icon className="h-4 w-4" />
                    {mod.label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500">
                    {t.dashboard.plannedBadge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Account footer */}
          <div className="mt-auto border-t border-zinc-100 pt-4">
            <div className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
                {user?.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-zinc-950">{user?.full_name}</p>
                <p className="truncate text-[11px] text-zinc-500">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.dashboard.signOut}
            </button>
          </div>
        </aside>

        {/* Main area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-medium text-zinc-500">{t.brandTagline}</p>
            </div>
            <div className="flex items-center gap-3">
              <LanguageToggle />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition lg:hidden cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.dashboard.signOut}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-2">
          {activeNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-3 text-xs font-semibold transition ${
                  isActive ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-700'
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
