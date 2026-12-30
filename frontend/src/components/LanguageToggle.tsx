import { useLanguage } from '../i18n/LanguageContext'

export function LanguageToggle() {
  const { lang, setLang } = useLanguage()

  return (
    <div
      className="inline-flex items-center rounded-full border border-zinc-200 bg-white p-0.5 text-xs font-semibold shadow-2xs"
      role="group"
      aria-label="Language selector"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
          lang === 'en' ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:text-zinc-950'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('fr')}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
          lang === 'fr' ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:text-zinc-950'
        }`}
      >
        FR
      </button>
    </div>
  )
}
