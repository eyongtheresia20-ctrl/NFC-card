import { useState } from 'react'
import { Wifi } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

type CardFinish = 'black' | 'white'
type ScanMode = 'both' | 'qr' | 'nfc'

function MiniQrGraphic({ inverted }: { inverted: boolean }) {
  const fill = inverted ? '#ffffff' : '#09090b'
  return (
    <svg viewBox="0 0 29 29" className="h-14 w-14 sm:h-16 sm:w-16" aria-hidden="true">
      {/* Three finder squares */}
      <path
        fill={fill}
        d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1 1h3v3H3V3zm18-2h7v7h-7V1zm1 1v5h5V2h-5zm1 1h3v3h-3V3zM1 21h7v7H1v-7zm1 1v5h5v-5H2zm1 1h3v3H3v-3z"
      />
      {/* Data modules */}
      <path
        fill={fill}
        d="M10 1h2v2h-2V1zm4 0h3v2h-3V1zm-2 3h2v3h-2V4zm4 1h2v2h-2V5zm-6 3h2v2h-2V8zm4 0h4v2h-4V8zm-13 2h2v3H1v-3zm4 1h3v2H5v-2zm5 0h2v4h-2v-4zm4 1h3v2h-3v-2zm5-1h2v3h-2v-3zm4 0h4v2h-4v-2zm-22 4h3v2H1v-2zm5 1h2v2H6v-2zm5 0h4v2h-4v-2zm6-1h2v3h-2v-3zm4 1h3v2h-3v-2zm4 0h2v4h-2v-4zm-24 2h2v2H1v-2zm10 1h2v3h-2v-3zm4 0h2v2h-2v-2zm4 1h4v2h-4v-2zm-8 3h3v2h-3v-2zm5 1h2v3h-2v-3zm4 0h3v2h-3v-2zm4 1h3v2h-3v-2zm-12 2h3v2h-3v-2zm6 1h2v2h-2v-2zm4 0h3v2h-3v-2z"
      />
    </svg>
  )
}

export function CardVisualShowcase() {
  const { t } = useLanguage()
  const [finish, setFinish] = useState<CardFinish>('black')
  const [mode, setMode] = useState<ScanMode>('both')

  const isDark = finish === 'black'
  const showQr = mode === 'qr' || mode === 'both'
  const showNfc = mode === 'nfc' || mode === 'both'

  const modeDescription =
    mode === 'both'
      ? t.cardPreview.bothNote
      : mode === 'qr'
        ? t.cardPreview.qrOnlyNote
        : t.cardPreview.nfcOnlyNote

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-xl shadow-zinc-900/5">
      {/* Interactive Visual Cards */}
      <div className="relative grid gap-4 sm:grid-cols-2">
        {/* FRONT CARD */}
        <div
          className={`relative aspect-[1.586/1] w-full rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 ${
            isDark
              ? 'matte-card-dark text-white border border-white/10'
              : 'matte-card-light text-zinc-900 border border-zinc-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${
                isDark ? 'text-zinc-400' : 'text-zinc-500'
              }`}
            >
              {t.cardPreview.frontLabel}
            </span>
          </div>
          <div className="my-auto text-center">
            <p
              className={`text-lg sm:text-xl font-bold tracking-tight ${
                isDark ? 'text-white/90' : 'text-zinc-900'
              }`}
            >
              Karda
            </p>
            <p
              className={`mt-1 text-[11px] ${
                isDark ? 'text-zinc-400' : 'text-zinc-500'
              }`}
            >
              {t.cardPreview.blankFront}
            </p>
          </div>
          <div className="h-3" />
        </div>

        {/* BACK CARD */}
        <div
          className={`relative aspect-[1.586/1] w-full rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 ${
            isDark
              ? 'matte-card-dark text-white border border-white/10'
              : 'matte-card-light text-zinc-900 border border-zinc-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${
                isDark ? 'text-zinc-400' : 'text-zinc-500'
              }`}
            >
              {t.cardPreview.backLabel}
            </span>
            {showNfc && (
              <span
                className={`inline-flex items-center gap-1 text-xs ${
                  isDark ? 'text-white/80' : 'text-zinc-800'
                }`}
                title="NFC Ready"
              >
                <Wifi className="h-4 w-4 rotate-90" />
              </span>
            )}
          </div>

          <div className="my-auto flex items-center justify-center">
            {showQr ? (
              <div
                className={`rounded-xl p-2 ${
                  isDark ? 'bg-white/5 ring-1 ring-white/10' : 'bg-zinc-950/5 ring-1 ring-zinc-950/10'
                }`}
              >
                <MiniQrGraphic inverted={isDark} />
              </div>
            ) : (
              <span
                className={`text-[11px] uppercase tracking-[0.18em] ${
                  isDark ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                100% Blank
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-mono ${
                isDark ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              {showQr ? 'karda.app/t/K8M2P9' : 'NFC • NTAG215'}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {t.cardPreview.colorLabel}
          </span>
          <div className="inline-flex rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setFinish('black')}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                finish === 'black'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-900 ring-1 ring-white/40" />
              {t.cardPreview.black}
            </button>
            <button
              type="button"
              onClick={() => setFinish('white')}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                finish === 'white'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-zinc-300" />
              {t.cardPreview.white}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {t.cardPreview.modeLabel}
          </span>
          <div className="inline-flex flex-wrap rounded-xl bg-zinc-100 p-1 gap-1">
            {(['qr', 'nfc', 'both'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === option
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {option === 'qr'
                  ? t.cardPreview.qrOnly
                  : option === 'nfc'
                    ? t.cardPreview.nfcOnly
                    : t.cardPreview.both}
              </button>
            ))}
          </div>
        </div>

        <p className="rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600 border border-zinc-200/80">
          {modeDescription}
        </p>
      </div>
    </div>
  )
}
