interface BrandLogoProps {
  compact?: boolean
  inverted?: boolean
}

export function BrandLogo({ compact = false, inverted = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-transform ${
          inverted
            ? 'border-white/20 bg-white text-zinc-950'
            : 'border-zinc-800 bg-zinc-950 text-white shadow-sm'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M8 10h3v4H8z" fill="currentColor" stroke="none" />
          <path d="M14.5 9.5a3.5 3.5 0 0 1 0 5" strokeLinecap="round" />
          <path d="M16.8 8a5.8 5.8 0 0 1 0 8" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`text-lg font-extrabold tracking-tight ${
            inverted ? 'text-white' : 'text-zinc-950'
          }`}
        >
          Karda
        </span>
      )}
    </div>
  )
}
