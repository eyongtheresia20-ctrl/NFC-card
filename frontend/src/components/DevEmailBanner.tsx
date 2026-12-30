import { ExternalLink, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext'

interface DevEmailBannerProps {
  actionUrl: string
}

export function DevEmailBanner({ actionUrl }: DevEmailBannerProps) {
  const { t } = useLanguage()

  let relativePath = actionUrl
  try {
    const parsed = new URL(actionUrl)
    relativePath = `${parsed.pathname}${parsed.search}`
  } catch {
    // Keep raw url if already relative
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="flex items-start gap-3">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-semibold">{t.auth.devEmailBannerTitle}</p>
          <p className="text-xs text-amber-800">{t.auth.devEmailBannerDesc}</p>
          <Link
            to={relativePath}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 transition"
          >
            {t.auth.openDevLink}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
